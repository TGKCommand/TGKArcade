const O=Date,off=12*3600e3;globalThis.OFF=off;class D extends O{constructor(...a){if(a.length)super(...a);else super(O.now()+off)}static now(){return O.now()+off}}globalThis.Date=D;
