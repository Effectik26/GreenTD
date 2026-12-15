from pathlib import Path
s=Path('../backup18.mjs').read_text()
s=s.replace('    const plan = [];','    const plan = [];')
i=s.index('    const pads =');j=s.index('    const types =');s=s[:i]+'''    const pads =
      map === "pass"
        ? g >= 2
          ? [4,1,0,8,5,7,9,3,2,6,10]
          : [0,1,5,7,8,2,3,4,9,6,10]
        : {solo:[7,0,6,2,9,8,1,5,4,3,10],duo:[5,1,3,9,6,4,2,7,8,0,10],trio:[5,9,4,0,8,7,1,6,3,2,10]}[map];
'''+s[j:]
s=s.replace('    function add(j, l = 1) {','''    if(siegePlan && map==="solo"){
      function rank(j,k,l=5,branch=1,aura=0){
        for(let step=0;step<l;step++)plan.push({id:j,k,branch,aura});
      }
      rank(7,3,1);rank(0,8,1);rank(6,0,1);rank(7,3,2);rank(6,0,4);rank(7,3,1);
      rank(0,8,2);rank(2,8,3);rank(4,8,3);
      rank(15,5);rank(5,8,3);rank(3,8,3);
      rank(17,7,5,1,1);rank(14,5);rank(11,7,5,1,3);
      rank(7,3,1);rank(9,3);rank(1,5);rank(13,5);rank(12,5);rank(16,5);rank(10,5);
      plan.scout=scout;return plan;
    }
    function add(j, l = 1) {''')
s=s.replace('      function build() {','''      if(siegePlan&&map==="solo"&&s.w===34){
        plan.length=0;
        for(const id of [0,2,3,4,5]) command(s,i,{op:"sell",id})
        for(const id of [3,5,2,4,0])plan.push(...Array(5).fill({id,k:id===2?7:5,aura:8,branch:2}))
      }
      function build() {''')
Path('run-match.mjs').write_text(s)
