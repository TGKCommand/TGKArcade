import json,sys
R=json.load(open(sys.argv[1]))
print(R['car'], R['dims']); 
for k,v in R['stages'].items():
    if isinstance(v,list): print(' ',k.ljust(11), ' '.join(f"{p['kind'][:4]}{'+' if p['side']>0 else '-'}:{p['sev']}{'X' if p['off'] else ''}{'L' if p['lamp'] else ''}" for p in v))
    else: print(' ',k, v)
print('  drops after rear hit', R.get('dropsAfterRearHit')); print('  drops after rolls', R['drops']); print('  after25', R['dropsAfter25s'], 'cap', R['dropsCapCheck']); print('  repair same', R['repair']['partsSame'], json.dumps(R['repair']['diffs'][:2])[:600]); print('  leak', R['leak']); print('  errs', R['errs'])
