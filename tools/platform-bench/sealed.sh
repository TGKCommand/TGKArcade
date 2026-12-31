#!/bin/bash
# Runs a command in a sealed box: its own network with nothing in it but this machine. No address on the internet exists in there, so a test CANNOT reach the live game, its server or its database.
exec unshare -rn python3 -c "
import socket,fcntl,struct,os,sys
s=socket.socket(); fcntl.ioctl(s,0x8914,struct.pack('16sH14s',b'lo',0x1|0x40,b'')); s.close()
os.environ['SEALED']='1'; [os.environ.pop(k,None) for k in list(os.environ) if k.lower().endswith('_proxy')]; os.execvp(sys.argv[1],sys.argv[1:])" "$@"
