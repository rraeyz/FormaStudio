"""Yerel ürün testleri için parametrik vazo."""
from base64 import b64encode
from math import cos,sin,tau
import json
import struct
import zlib

def glaze():
    def chunk(tag,data):
        return struct.pack(">I",len(data))+tag+data+struct.pack(">I",zlib.crc32(tag+data))
    header=struct.pack(">IIBBBBB",8,8,8,2,0,0,0)
    pixels=b"".join(b"\0"+(b"\xf0\x55\x20" if i in (0,3,4,7) else b"\x0b\x72\xbd")*8 for i in range(8))
    return b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",header)+chunk(b"IDAT",zlib.compress(pixels))+chunk(b"IEND",b"")


def vessel(binary,sides=16,textured=False):
    coords=[]
    profile=[(0,-1),(.6,-1),(.85,-.25),(.76,.3),(.38,.76),(.38,1),(.3,1),(.3,.7),(0,.6)]
    def point(i,j):
        radius,y=profile[i]
        return [radius*cos(tau*j/sides),y,radius*sin(tau*j/sides)]
    for i in range(len(profile)-1):
        for j in range(sides):
            a,b,c,d=point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)
            coords.extend(a+b+c+a+c+d)
    buf=struct.pack('<'+'f'*len(coords),*coords)
    model={"asset":{"version":"2.0"},"scene":0,"scenes":[{"nodes":[0]}],"nodes":[{"mesh":0}],
        "meshes":[{"primitives":[{"attributes":{"POSITION":0},"material":0}]}],
        "materials":[{"doubleSided":True,"pbrMetallicRoughness":{"baseColorFactor":[.58,.14,.055,1],"metallicFactor":0}}],
        "accessors":[{"bufferView":0,"componentType":5126,"count":len(coords)//3,"type":"VEC3","min":[-.85,-1,-.85],"max":[.85,1,.85]}],
        "bufferViews":[{"buffer":0,"byteOffset":0,"byteLength":len(buf)}],"buffers":[{"byteLength":len(buf)}]}
    if textured:
        image=glaze()
        uv=[v for y in coords[1::3] for v in (.5,(1-y)/2)]
        tex=struct.pack("<"+"f"*len(uv),*uv)
        model["bufferViews"].append(dict(buffer=0,byteOffset=len(buf),byteLength=len(tex)))
        buf+=tex
        model["accessors"].append(dict(bufferView=1,componentType=5126,count=len(coords)//3,type="VEC2"))
        model["meshes"][0]["primitives"][0]["attributes"]["TEXCOORD_0"]=1
        model["materials"][0]["pbrMetallicRoughness"]=dict(baseColorTexture={"index":0},metallicFactor=0)
        model["textures"]=[dict(source=0)]
        if binary:
            model["bufferViews"].append(dict(buffer=0,byteOffset=len(buf),byteLength=len(image)))
            buf+=image+b"\0"*(-len(image)%4)
            model["images"]=[dict(bufferView=2,mimeType="image/png")]
        else:
            model["images"]=[dict(uri="data:image/png;base64,"+b64encode(image).decode())]
        model["buffers"][0]["byteLength"]=len(buf)
    if not binary:
        model["buffers"][0]["uri"]="data:application/octet-stream;base64,"+b64encode(buf).decode()
        return json.dumps(model).encode()
    data=json.dumps(model).encode()
    data+=b' '*(-len(data)%4)
    return struct.pack('<4sIII4s',b'glTF',2,28+len(data)+len(buf),len(data),b'JSON')+data+struct.pack('<I4s',len(buf),b'BIN\0')+buf
