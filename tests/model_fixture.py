"""Yerel ürün testleri için parametrik vazo."""
from base64 import b64encode
from math import cos,sin,tau
import json
import struct

def vessel(binary,sides=16):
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
    if not binary:
        model["buffers"][0]["uri"]="data:application/octet-stream;base64,"+b64encode(buf).decode()
        return json.dumps(model).encode()
    data=json.dumps(model).encode()
    data+=b' '*(-len(data)%4)
    return struct.pack('<4sIII4s',b'glTF',2,28+len(data)+len(buf),len(data),b'JSON')+data+struct.pack('<I4s',len(buf),b'BIN\0')+buf
