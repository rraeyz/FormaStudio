import {Box3,DirectionalLight,HemisphereLight,LoadingManager,PerspectiveCamera,Scene,Vector3,WebGLRenderer} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// WebGL kapalıysa küçük modellerin üçgenlerini derinliğe göre sırala.
function software(canvas,root){
  const ctx=canvas.getContext('2d'),triangles=[];
  root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const {index,attributes:{position}}=mesh.geometry;
    const n=index?.count??position.count;
    if(triangles.length+n/3>24000)throw Error('Bu ayrıntı düzeyi için WebGL 2 gerekli.');
    const color=mesh.material.color?.clone();
    const vertex=i=>new Vector3().fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld);
    for(let i=0;i+2<n;i+=3)triangles.push({vertices:[vertex(i),vertex(i+1),vertex(i+2)],color});
  });
  if(!triangles.length)throw Error('Üçgen yüzey bulunamadı.');
  const light=new Vector3(-1,2,3).normalize(),size=canvas.width;
  return {
    mode:'Basit görünüm · dokular gösterilmiyor',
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
  if(!context)return software(canvas,root);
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
      root.traverse(obj=>{
        obj.geometry?.dispose();
        if(!obj.material)return;
        for(const item of Object.values(obj.material)){
          if(item?.isTexture){item.image?.close?.();item.dispose();}
        }
        obj.material.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
    }
  };
}
