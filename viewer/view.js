import {Color,Vector2,SRGBColorSpace,Box3,DirectionalLight,HemisphereLight,LoadingManager,PerspectiveCamera,Scene,Vector3,WebGLRenderer} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// Basit görünümde her yüzün merkezinden tek renk al. Büyük görselleri tam boy okumayız.
function sampleTexture(map,uv,index,color){
  if(!map?.image||!uv)return;
  const tile=document.createElement('canvas');
  tile.width=tile.height=128;
  const ctx=tile.getContext('2d');
  ctx.drawImage(map.image,0,0,128,128);
  const pixels=ctx.getImageData(0,0,128,128).data;
  map.updateMatrix();
  const point=new Vector2(),corner=new Vector2();
  return start=>{
    point.set(0,0);
    for(let i=start;i<start+3;i++)
      point.add(corner.fromBufferAttribute(uv,index?index.getX(i):i));
    map.transformUv(point.multiplyScalar(1/3));
    const cell=x=>Math.max(0,Math.min(127,Math.floor(x*128)));
    const k=4*(cell(point.x)+128*cell(point.y));
    return new Color().setRGB(pixels[k]/255,pixels[k+1]/255,pixels[k+2]/255,SRGBColorSpace).multiply(color);
  };
}

function release(root){
  const seen=new Set();
  root.traverse(obj=>{
    obj.geometry?.dispose();
    if(!obj.material||seen.has(obj.material))return;
    seen.add(obj.material);
    for(const item of Object.values(obj.material)){
      if(!item?.isTexture||seen.has(item))continue;
      seen.add(item);
      item.image?.close?.();
      item.dispose();
    }
    obj.material.dispose();
  });
}

// WebGL olmayan cihazlarda yoğun yüzeylerde yakın köşeleri birleştir.
// Her hücre için gerçek bir model köşesi kullan. Özgün veriyi değiştirme.
function simpleFaces(root){
  const meshes=[];
  let count=0;
  root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const {index,attributes:{position}}=mesh.geometry;
    const n=index?.count??position.count;
    count+=Math.floor(n/3);
    meshes.push({mesh,n,index,position});
  });
  const limit=24000,levels=count>limit?[128,64,32,16]:[0];
  for(const scale of levels){
    const faces=[];
    for(const {mesh,n,index,position} of meshes){
      const cells=new Map();
      function vertex(i){
        const point=new Vector3().fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld);
        if(!scale)return point;
        const key=[point.x,point.y,point.z].map(v=>Math.round(v*scale)).join(',');
        const found=cells.get(key);
        if(found)return found;
        cells.set(key,point);
        return point;
      }
      for(let i=0;i+2<n;i+=3){
        const a=vertex(i),b=vertex(i+1),c=vertex(i+2);
        if(a===b||b===c||c===a)continue;
        faces.push({mesh,i,vertices:[a,b,c]});
        if(faces.length>limit)break;
      }
      if(faces.length>limit)break;
    }
    if(faces.length&&faces.length<=limit)return {faces,simplified:scale>0};
  }
  throw Error('Bu ayrıntı düzeyi için WebGL 2 gerekli.');
}

// Yazılımsal görünümde üçgenleri derinliğe göre sırala.
function software(canvas,root){
  const ctx=canvas.getContext('2d');
  const {faces,simplified}=simpleFaces(root);
  let textured=false,current,sample,color;
  const triangles=faces.map(({mesh,i,vertices})=>{
    if(current!==mesh){
      current=mesh;
      const map=mesh.material.map;
      const uv=mesh.geometry.attributes[map?.channel?'uv'+map.channel:'uv'];
      color=mesh.material.color?.clone();
      sample=sampleTexture(map,uv,mesh.geometry.index,color);
      if(sample)textured=true;
    }
    return {vertices,color:sample?sample(i):color};
  });
  const light=new Vector3(-1,2,3).normalize(),size=canvas.width;
  return {
    mode:'Basit görünüm'+(simplified?' · sadeleştirilmiş yüzey':'')+(textured?' · örneklenmiş doku renkleri':''),
    draw(x,y,zoom){
      ctx.clearRect(0,0,size,size);
      const cos=Math.cos(y),sin=Math.sin(y),cy=Math.cos(x),sy=Math.sin(x);
      const faces=triangles.map(({vertices,color})=>{
        const points=vertices.map(v=>{
          const z=v.z*cos-v.x*sin;
          return new Vector3(v.x*cos+v.z*sin,v.y*cy-z*sy,v.y*sy+z*cy);
        });
        return {points,color,z:points[0].z+points[1].z+points[2].z};
      });
      for(const {points:[a,b,c],color} of faces.sort((a,b)=>a.z-b.z)){
        const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
        const shade=.28+.65*Math.abs(normal.dot(light));
        ctx.fillStyle=ctx.strokeStyle=color?.clone().multiplyScalar(shade).getStyle()||'#607d79';
        ctx.beginPath();
        for(const v of [a,b,c])ctx.lineTo(size*(.5+.45*zoom*v.x),size*(.5-.45*zoom*v.y));
        ctx.closePath();ctx.fill();ctx.stroke();
      }
    },
    dispose(){triangles.length=0;}
  };
}

export async function open(canvas,bytes){
  const manager=new LoadingManager();
  manager.setURLModifier(url=>{
    if(!/^(?:data:|blob:)/i.test(url))throw Error('Harici dosya kullanılamaz.');
    return url;
  });
  const {scene:root}=await new GLTFLoader(manager).parseAsync(bytes,'');
  const box=new Box3().setFromObject(root),extent=box.getSize(new Vector3()).length();
  if(!Number.isFinite(extent)||!extent)throw Error('Model boyutu geçersiz.');
  const scale=2/extent;
  root.position.sub(box.getCenter(new Vector3())).multiplyScalar(scale);
  root.scale.multiplyScalar(scale);
  root.updateMatrixWorld(true);
  const context=canvas.getContext('webgl2',{antialias:true,alpha:true});
  if(!context){
    try{return software(canvas,root);}
    finally{release(root);}
  }
  const renderer=new WebGLRenderer({canvas,context,alpha:true,antialias:true});
  const scene=new Scene(),camera=new PerspectiveCamera(36,1,.01,30);
  const key=new DirectionalLight(0xfff5e4,2.5),fill=new DirectionalLight(0xe6f4ff,1.5);
  key.position.set(-3,4,5);fill.position.set(4,2,-2);
  scene.add(root,key,fill,new HemisphereLight(0xffffff,0xbcc7d4,1.65));
  // Ortam haritası bulunmayan metal nesneler de okunabilsin.
  root.traverse(obj=>{if(obj.material?.metalness>.8)obj.material.metalness=.8;});
  return {
    mode:'WebGL 2',
    draw(x,y,zoom){
      root.rotation.set(x,y,0);
      camera.position.z=3.55/zoom;
      renderer.render(scene,camera);
    },
    dispose(){
      release(root);
      renderer.dispose();
      renderer.forceContextLoss();
    }
  };
}
