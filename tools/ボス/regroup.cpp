// regroup.py と同じ計算（部品分けの境目を分割前の原本へ移す）を、約150MBのメモリで行う。出力は位置・法線・uvだけ（色画像は tex.py が一体.glbから直接読む）。
// clang++ -O2 -std=c++17 regroup.cpp -o regroup ; regroup <ほどいた一体GLB> <ほどいた分割GLB> <出力GLB>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cmath>
#include <string>
#include <vector>
#include <map>
#include <array>
#include <sys/mman.h>
#include <sys/stat.h>
#include <fcntl.h>
using namespace std;typedef unsigned U;typedef long long L;
struct J{int t=0;double n=0;string s;vector<J>a;map<string,J>o;const J&operator[](const char*k)const{static J z;auto i=o.find(k);return i==o.end()?z:i->second;}const J&operator[](int i)const{return a[i];}bool has(const char*k)const{return o.count(k);}double d(double v)const{return t==1?n:v;}};
struct Ps{const char*p;void w(){while(*p==' '||*p=='\n'||*p=='\t'||*p=='\r')p++;}string st(){string r;p++;while(*p!='"'){if(*p=='\\'){p++;r+=*p++;}else r+=*p++;}p++;return r;}
 J v(){w();J j;if(*p=='{'){j.t=4;p++;w();while(*p!='}'){string k=st();w();p++;j.o[k]=v();w();if(*p==','){p++;w();}}p++;}else if(*p=='['){j.t=3;p++;w();while(*p!=']'){j.a.push_back(v());w();if(*p==','){p++;w();}}p++;}else if(*p=='"'){j.t=2;j.s=st();}else if(!strncmp(p,"true",4)||!strncmp(p,"null",4))p+=4;else if(!strncmp(p,"false",5))p+=5;else{char*e;j.t=1;j.n=strtod(p,&e);p=e;}return j;}};
struct A{const unsigned char*b;L st,n;int ct;const float*f(L i)const{return(const float*)(b+st*i);}U u(L i)const{const unsigned char*q=b+st*i;return ct==5125?*(const U*)q:ct==5123?*(const unsigned short*)q:*q;}};
struct G{const unsigned char*m;J j;const unsigned char*b;G(const char*f){int d=open(f,O_RDONLY);struct stat s;if(d<0||fstat(d,&s)){perror(f);exit(1);}m=(const unsigned char*)mmap(0,s.st_size,PROT_READ,MAP_PRIVATE,d,0);U n=*(U*)(m+12);string t((const char*)m+20,n);Ps p{t.c_str()};j=p.v();b=m+20+n+8;}
 A acc(int i)const{const J&a=j["accessors"][i],&v=j["bufferViews"][(int)a["bufferView"].n];int c=(int)a["componentType"].n,k=a["type"].s=="SCALAR"?1:a["type"].s=="VEC2"?2:a["type"].s=="VEC3"?3:4,z=c==5126||c==5125?4:c==5123?2:1;return{b+(L)v["byteOffset"].d(0)+(L)a["byteOffset"].d(0),(L)v["byteStride"].d(z*k),(L)a["count"].n,c};}};
int main(int c,char**v){if(c<4)return 2;G w(v[1]),s(v[2]);const J&p=w.j["meshes"][0]["primitives"][0];A P=w.acc(p["attributes"]["POSITION"].n),N=w.acc(p["attributes"]["NORMAL"].n),T=w.acc(p["attributes"]["TEXCOORD_0"].n),I=w.acc(p["indices"].n);L n=I.n/3;if(P.ct!=5126||N.ct!=5126||T.ct!=5126){puts("位置がfloatでない");return 1;}
 const float h=2e-4f;vector<float>C(n*3);vector<unsigned short>Lb(n);vector<string>nm;vector<array<float,3>>tr;L q=0;
 for(auto&nd:s.j["nodes"].a){if(!nd.has("mesh"))continue;const J&m=s.j["meshes"][(int)nd["mesh"].n]["primitives"][0];A a=s.acc(m["attributes"]["POSITION"].n),i=s.acc(m["indices"].n);array<float,3>t{0,0,0};if(nd.has("translation"))for(int k=0;k<3;k++)t[k]=nd["translation"][k].n;for(L e=0;e<i.n;e+=3){if(q>=n){puts("分割のほうが面が多い");return 1;}const float*x=a.f(i.u(e)),*y=a.f(i.u(e+1)),*z=a.f(i.u(e+2));for(int k=0;k<3;k++)C[q*3+k]=(x[k]+y[k]+z[k])/3+t[k];Lb[q++]=nm.size();}nm.push_back(nd["name"].s);tr.push_back(t);}
 if(llabs(q-n)>n*2e-5){printf("面の数が違う %lld %lld\n",q,n);return 1;}if(q!=n)printf("分割で消えた面 %lld（隣の部品へ入れる）\n",n-q);
 const U H=1<<23;auto key=[&](int x,int y,int z){return((U)x*73856093u^(U)y*19349663u^(U)z*83492791u)&(H-1);};vector<int>hd(H,-1),nx(n);auto g=[&](float x){return(int)floorf((x+4)/h);};for(L i=0;i<q;i++){U k=key(g(C[i*3]),g(C[i*3+1]),g(C[i*3+2]));nx[i]=hd[k];hd[k]=i;}
 vector<int>lab(n,-1);L miss=0;double mx=0;vector<L>cnt(nm.size()),want(nm.size());for(L e=0;e<q;e++)want[Lb[e]]++;for(L e=0;e<n;e++){const float*x=P.f(I.u(e*3)),*y=P.f(I.u(e*3+1)),*z=P.f(I.u(e*3+2));float b[3];int G0[3],S[3];for(int k=0;k<3;k++){b[k]=(x[k]+y[k]+z[k])/3;float f=(b[k]+4)/h;G0[k]=(int)floorf(f);S[k]=f-G0[k]>=.5f?1:-1;}float bs=1e9;int bi=-1;for(int d=0;d<8;d++){for(int i=hd[key(G0[0]+(d&1?S[0]:0),G0[1]+(d&2?S[1]:0),G0[2]+(d&4?S[2]:0))];i>=0;i=nx[i]){float r=0;for(int k=0;k<3;k++)r=fmaxf(r,fabsf(C[(L)i*3+k]-b[k]));if(r<bs){bs=r;bi=i;}}}if(bi>=0&&bs<h){lab[e]=Lb[bi];cnt[lab[e]]++;if(bs>mx)mx=bs;}else miss++;}
 L df=0;for(size_t k=0;k<nm.size();k++)df+=llabs(cnt[k]-want[k]);printf("面 %lld 部品 %zu 相手なし %lld ずれ最大 %.2e 部品ごとの面数の食い違い計 %lld\n",n,nm.size(),miss,mx,df);if(miss>n*2e-5+llabs(n-q)+1){puts("突き合わせに失敗");return 1;}
 vector<float>().swap(C);vector<int>().swap(hd);vector<int>().swap(nx);
 if(miss){vector<int>vl(P.n,-1);for(L e=0;e<n;e++)if(lab[e]>=0)for(int k=0;k<3;k++)vl[I.u(e*3+k)]=lab[e];for(L e=0;e<n;e++)if(lab[e]<0)for(int k=0;k<3;k++)if(vl[I.u(e*3+k)]>=0)lab[e]=vl[I.u(e*3+k)];for(L e=0;e<n;e++)if(lab[e]<0){puts("隣からも決まらない面");return 1;}}
 if(c>4){vector<unsigned short>o(lab.begin(),lab.end());FILE*F=fopen(v[4],"wb");fwrite(o.data(),2,n,F);fclose(F);} // 面ごとの部品番号(任意の5番目の引数)
 vector<L>at(nm.size()+1);for(L e=0;e<n;e++)at[lab[e]+1]++;for(size_t k=0;k<nm.size();k++)at[k+1]+=at[k];vector<U>od(n);{auto a=at;for(L e=0;e<n;e++)od[a[lab[e]]++]=e;}
 string bin=string(v[3])+".bin";FILE*F=fopen(bin.c_str(),"wb");string ac,bv,ms,nd,ch;L pos=0;int na=0;vector<int>mp(P.n,-1);char t[400];auto view=[&](L z){snprintf(t,400,"%s{\"buffer\":0,\"byteOffset\":%lld,\"byteLength\":%lld}",bv.empty()?"":",",pos,z);bv+=t;pos+=z;};
 for(size_t k=0;k<nm.size();k++){vector<U>u,ix;for(L e=at[k];e<at[k+1];e++)for(int d=0;d<3;d++){U x=I.u((L)od[e]*3+d);if(mp[x]<0){mp[x]=u.size();u.push_back(x);}ix.push_back(mp[x]);}vector<float>o(u.size()*3);float lo[3]={9,9,9},hi[3]={-9,-9,-9};for(size_t i=0;i<u.size();i++)for(int d=0;d<3;d++){float f=P.f(u[i])[d]-tr[k][d];o[i*3+d]=f;lo[d]=fminf(lo[d],f);hi[d]=fmaxf(hi[d],f);}fwrite(o.data(),4,o.size(),F);view(o.size()*4);
  for(size_t i=0;i<u.size();i++)for(int d=0;d<3;d++)o[i*3+d]=N.f(u[i])[d];fwrite(o.data(),4,o.size(),F);view(o.size()*4);for(size_t i=0;i<u.size();i++)for(int d=0;d<2;d++)o[i*2+d]=T.f(u[i])[d];fwrite(o.data(),4,u.size()*2,F);view(u.size()*8);fwrite(ix.data(),4,ix.size(),F);view(ix.size()*4);for(U x:u)mp[x]=-1;
  int B=na;snprintf(t,400,"%s{\"bufferView\":%d,\"componentType\":5126,\"count\":%zu,\"type\":\"VEC3\",\"min\":[%.8g,%.8g,%.8g],\"max\":[%.8g,%.8g,%.8g]}",na?",":"",B,u.size(),lo[0],lo[1],lo[2],hi[0],hi[1],hi[2]);ac+=t;snprintf(t,400,",{\"bufferView\":%d,\"componentType\":5126,\"count\":%zu,\"type\":\"VEC3\"},{\"bufferView\":%d,\"componentType\":5126,\"count\":%zu,\"type\":\"VEC2\"},{\"bufferView\":%d,\"componentType\":5125,\"count\":%zu,\"type\":\"SCALAR\"}",B+1,u.size(),B+2,u.size(),B+3,ix.size());ac+=t;na+=4;
  snprintf(t,400,"%s{\"name\":\"%s\",\"primitives\":[{\"attributes\":{\"POSITION\":%d,\"NORMAL\":%d,\"TEXCOORD_0\":%d},\"indices\":%d}]}",k?",":"",nm[k].c_str(),B,B+1,B+2,B+3);ms+=t;snprintf(t,400,",{\"name\":\"%s\",\"mesh\":%zu,\"translation\":[%.9g,%.9g,%.9g]}",nm[k].c_str(),k,tr[k][0],tr[k][1],tr[k][2]);nd+=t;ch+=(k?",":"")+to_string(k+1);}
 fclose(F);string js="{\"asset\":{\"version\":\"2.0\",\"generator\":\"regroup\"},\"scene\":0,\"scenes\":[{\"nodes\":[0]}],\"nodes\":[{\"name\":\"root\",\"children\":["+ch+"]}"+nd+"],\"meshes\":["+ms+"],\"accessors\":["+ac+"],\"bufferViews\":["+bv+"],\"buffers\":[{\"byteLength\":"+to_string(pos)+"}]}";while(js.size()%4)js+=' ';
 F=fopen(v[3],"wb");U hdr[5]={0x46546C67,2,(U)(28+js.size()+pos),(U)js.size(),0x4E4F534A};fwrite(hdr,4,5,F);fwrite(js.data(),1,js.size(),F);U h2[2]={(U)pos,0x004E4942};fwrite(h2,4,2,F);FILE*R=fopen(bin.c_str(),"rb");vector<char>bf(1<<20);size_t r;while((r=fread(bf.data(),1,bf.size(),R)))fwrite(bf.data(),1,r,F);fclose(R);fclose(F);remove(bin.c_str());printf("保存 %s %.0fMB\n",v[3],(28+js.size()+pos)/1048576.);}
