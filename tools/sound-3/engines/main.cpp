#include "../scripting/include/compiler.h"
#include "../include/piston_engine_simulator.h"
#include "../include/units.h"
#include <cstdio>
#include <cmath>
#include <vector>

static std::vector<float> A,B,I; static bool rec=false;
static void dump(double *b,int n,Engine *e){ if(!rec) return; double l=0,r=0; for(int i=0;i<n;++i) (i&1?r:l)+=b[i]; if(n==1) r=l; A.push_back(l);B.push_back(r); double f=0; for(int i=0;i<e->getIntakeCount();++i) f+=e->getIntake(i)->m_system.pressure()-units::pressure(1.0,units::atm); I.push_back(f); }
static std::vector<float> Q;
void (*g_dump)(double *,int,Engine *)=dump;
int main(int c,char**v){ // script out freq throttle rpm0 rpm1 seconds
  es_script::Compiler k; k.initialize(); if(!k.compile(v[1])){fprintf(stderr,"compile failed\n");return 1;} auto o=k.execute(); k.destroy();
  Engine *e=o.engine; int fq=atoi(v[3]); double th=atof(v[4]),r0=atof(v[5]),r1=atof(v[6]),T=atof(v[7]);
  auto *s=static_cast<PistonEngineSimulator*>(e->createSimulator(o.vehicle,o.transmission)); e->calculateDisplacement(); s->setSimulationFrequency(fq); s->setFluidSimulationSteps(8);
  o.transmission->changeGear(-1); e->getIgnitionModule()->m_enabled=true; e->setSpeedControl(th);
  s->m_dyno.m_hold=true; s->m_dyno.m_rotationSpeed=units::rpm(r0); s->m_starterMotor.m_enabled=true;
  s->startFrame(1.0/60); double w=1.2; long N=(long)((w+T)*fq); double tq=0; for(long i=0;i<N;++i){ double t=(double)i/fq; if(t>.25) s->m_dyno.m_enabled=true; if(t>.35) s->m_starterMotor.m_enabled=false; rec=t>=w; double u=rec?(t-w)/T:0; s->m_dyno.m_rotationSpeed=units::rpm(r0*pow(r1/r0,u)); s->simulateStep(); if(rec) Q.push_back(e->getRpm()); if(i%(fq/2)==fq/2-1) fprintf(stderr,"%.1f rpm %.0f tq %.0f\n",t,e->getRpm(),units::convert(s->getFilteredDynoTorque(),units::Nm)); }
  FILE*f=fopen(v[2],"wb"); for(size_t i=0;i<A.size();++i){float q[4]={A[i],B[i],I[i],Q[i]};fwrite(q,4,4,f);} fclose(f); fflush(stdout); _Exit(0); }
