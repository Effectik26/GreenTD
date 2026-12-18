import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { career, awardMerchantXp } from "./career.mjs";
import { award, applyReceipt, createProfile, tally, XP } from "./public/progression.mjs";
import { merchantMaxXp, merchantService } from "./public/merchant-config.mjs";
import { openStore } from "./profile-store.mjs";
const x=merchantService("xp").value,s={career:career(2),offline:2};
assert(awardMerchantXp(s,0,x));
assert.equal(s.career[0].merchantXp,x);
assert.equal(s.career[0].seq,1);
assert(!awardMerchantXp(s,1,x));
assert(!awardMerchantXp(s,0,-x));
assert(!awardMerchantXp(s,0,merchantMaxXp));
assert(!awardMerchantXp(s,2,x));
for(const d of ["easy","normal","hard","siege"]){
 for(const n of [0,4,12,20]){
  const base={...tally(),abyssXp:100,normal:25,boss:2};
  const w=award({...base,merchantXp:x},d,n),q=award(base,d,n);
  assert.equal(w.xp-q.xp,XP*x);
  assert.equal(w.abyssXp,100);
  assert.equal(w.gems,q.gems);
 }
}
const dir=mkdtempSync(join(tmpdir(),"green-merchant-receipt-"));
try{
 const first=openStore(dir);
 first.init("Тест");
 const id=randomUUID(), map="solo",d="hard",n=0;
 const c={...tally(),seq:1,seconds:1};delete c.merchantXp;
 assert(first.credit({id,map,d,n,c}));
 const paid={...c,merchantXp:x,seq:2};
 assert(first.credit({id,map,d,n,c:paid}));
 first.flush();
 const reopened=openStore(dir);
 assert.equal(reopened.view().xp,x*XP);
 assert.equal(reopened.view().gems,0);
 assert.equal(reopened.credit({id,map,d,n,c:paid}),undefined);
 assert.equal(reopened.credit({id,map,d,n,c:{...paid,seq:3,merchantXp:x-.1}}),undefined);
 assert.equal(reopened.credit({id,map,d,n,c:{...paid,seq:3,merchantXp:0}}),undefined);
 assert.equal(reopened.credit({id,map,d,n,c:{...paid,seq:3,merchantXp:merchantMaxXp+100}}),undefined);
} finally {rmSync(dir,{recursive:true,force:true});}
console.log("Merchant XP exact, no uniqueness crystals, cumulative receipts monotonic and persistent");
