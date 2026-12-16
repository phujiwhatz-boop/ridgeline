// droplet hydraulic erosion (after Hans Beyer / Sebastian Lague). usage: erode in.f32 out.f32 W H drops cellsize seed
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
static float *h;static int W,H;
static unsigned rs=1;static float rnd(){rs^=rs<<13;rs^=rs>>17;rs^=rs<<5;return (rs&0xffffff)/16777216.f;}
static void grad(float x,float y,float*gx,float*gy,float*hh){int i=(int)x,j=(int)y;float u=x-i,v=y-j;int k=j*W+i;
  float a=h[k],b=h[k+1],c=h[k+W],d=h[k+W+1];*gx=(b-a)*(1-v)+(d-c)*v;*gy=(c-a)*(1-u)+(d-b)*u;*hh=a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+d*u*v;}
int main(int argc,char**argv){W=atoi(argv[3]);H=atoi(argv[4]);int drops=atoi(argv[5]);float cs=atof(argv[6]);rs=atoi(argv[7])*2654435761u+1;
  h=malloc(sizeof(float)*W*H);FILE*f=fopen(argv[1],"rb");fread(h,4,W*H,f);fclose(f);
  for(int k=0;k<W*H;k++)h[k]/=cs; // work in cell units
  const float inertia=.06f,cap=5.f,minSlope=.01f,depo=.3f,eros=.3f,evap=.012f,grav=4.f;const int life=60,R=3;
  // erosion brush
  int bn=0;int bo[64];float bw[64];float ws=0;for(int dy=-R;dy<=R;dy++)for(int dx=-R;dx<=R;dx++){float d=sqrtf(dx*dx+dy*dy);if(d<R){bo[bn]=dy*W+dx;bw[bn]=R-d;ws+=R-d;bn++;}}for(int i=0;i<bn;i++)bw[i]/=ws;
  for(int n=0;n<drops;n++){float x=R+1+rnd()*(W-2*R-3),y=R+1+rnd()*(H-2*R-3),dx=0,dy=0,sp=1,wa=1,se=0;
    for(int l=0;l<life;l++){int i=(int)x,j=(int)y;float u=x-i,v=y-j;int k=j*W+i;float gx,gy,hh;grad(x,y,&gx,&gy,&hh);
      dx=dx*inertia-gx*(1-inertia);dy=dy*inertia-gy*(1-inertia);float L=sqrtf(dx*dx+dy*dy);if(L<1e-6f){float a=rnd()*6.2832f;dx=cosf(a);dy=sinf(a);L=1;}dx/=L;dy/=L;
      float nx=x+dx,ny=y+dy;if(nx<R+1||ny<R+1||nx>W-R-2||ny>H-R-2)break;float g2x,g2y,nh;grad(nx,ny,&g2x,&g2y,&nh);float dh=nh-hh;
      float c=fmaxf(-dh,minSlope)*sp*wa*cap;
      if(se>c||dh>0){float dep=dh>0?fminf(dh,se):(se-c)*depo;se-=dep;h[k]+=dep*(1-u)*(1-v);h[k+1]+=dep*u*(1-v);h[k+W]+=dep*(1-u)*v;h[k+W+1]+=dep*u*v;}
      else{float er=fminf((c-se)*eros,-dh);for(int b=0;b<bn;b++){int q=k+bo[b];float e=er*bw[b];float d=h[q]<e?h[q]:e;h[q]-=d;se+=d;}}
      sp=sqrtf(fmaxf(0,sp*sp+dh*grav));wa*=(1-evap);x=nx;y=ny;}}
  for(int k=0;k<W*H;k++)h[k]*=cs;f=fopen(argv[2],"wb");fwrite(h,4,W*H,f);fclose(f);return 0;}
