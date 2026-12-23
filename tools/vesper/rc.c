#include <math.h>
/* nearest hit distance of ray o,d with triangles; bucketed by y */
void cast(double*V,long*T,long nt,double*o,double*d,long n,double*best){for(long r=0;r<n;r++)best[r]=1e9;
#pragma omp parallel for schedule(dynamic,64)
for(long r=0;r<n;r++){double*O=o+3*r,*D=d+3*r;for(long t=0;t<nt;t++){double*a=V+3*T[3*t],*b=V+3*T[3*t+1],*c=V+3*T[3*t+2];
 if(D[1]==0){double y=O[1];if((a[1]<y&&b[1]<y&&c[1]<y)||(a[1]>y&&b[1]>y&&c[1]>y))continue;}else{double x=O[0],z=O[2];if((a[0]<x&&b[0]<x&&c[0]<x)||(a[0]>x&&b[0]>x&&c[0]>x)||(a[2]<z&&b[2]<z&&c[2]<z)||(a[2]>z&&b[2]>z&&c[2]>z))continue;}
 double e1[3],e2[3],P[3],Q[3],s[3];for(int k=0;k<3;k++){e1[k]=b[k]-a[k];e2[k]=c[k]-a[k];s[k]=O[k]-a[k];}
 P[0]=D[1]*e2[2]-D[2]*e2[1];P[1]=D[2]*e2[0]-D[0]*e2[2];P[2]=D[0]*e2[1]-D[1]*e2[0];double det=e1[0]*P[0]+e1[1]*P[1]+e1[2]*P[2];if(fabs(det)<1e-14)continue;double iv=1/det,u=(s[0]*P[0]+s[1]*P[1]+s[2]*P[2])*iv;if(u<-1e-7||u>1+1e-7)continue;
 Q[0]=s[1]*e1[2]-s[2]*e1[1];Q[1]=s[2]*e1[0]-s[0]*e1[2];Q[2]=s[0]*e1[1]-s[1]*e1[0];double v=(D[0]*Q[0]+D[1]*Q[1]+D[2]*Q[2])*iv;if(v<-1e-7||u+v>1+1e-7)continue;double h=(e2[0]*Q[0]+e2[1]*Q[1]+e2[2]*Q[2])*iv;if(h>1e-6&&h<best[r])best[r]=h;}}}
