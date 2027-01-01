// Maintain controls and images in place while authoritative snapshots update
// scores and live stats. Removing the pressed button between pointerdown and
// click used to lose the click, particularly during dense waves.
const key=node=>node.nodeType===1?[
 node.localName,node.id,node.getAttribute("class")?.trim().split(/\s+/)[0],
 node.getAttribute("data-a"),node.getAttribute("data-j"),node.getAttribute("data-uid"),node.getAttribute("data-command-identity"),
 node.getAttribute("data-action"),node.localName==="img"?node.getAttribute("src"):null,
 node.localName==="option"?node.getAttribute("value"):null
].join(":"):String(node.nodeType);
function patchNode(node,next){
 if(node.nodeType!==1){if(node.nodeValue!==next.nodeValue)node.nodeValue=next.nodeValue;return;}
 // These live widgets own animation/content updated independently after
 // draw(). They should not be reset to empty markup every host snapshot.
 if(node.matches(".matchRank,#map")||
    (node.matches(".solar")&&node.dataset.solarKey===next.dataset.solarKey))return;
 for(const a of [...node.attributes]){
  if(a.name==="open"&&node.localName==="details")continue;
  if(!next.hasAttribute(a.name))node.removeAttribute(a.name);
 }
 for(const a of next.attributes){
  if(a.name==="open"&&node.localName==="details")continue;
  if(node.getAttribute(a.name)!==a.value)node.setAttribute(a.name,a.value);
 }
 let index=0;
 for(const wanted of [...next.childNodes]){
  let current=node.childNodes[index];
  if(!current){node.append(wanted.cloneNode(true));index++;continue;}
  if(key(current)!==key(wanted)){
   const match=[...node.childNodes].slice(index+1).find(child=>key(child)===key(wanted));
   if(match){while(node.childNodes[index]!==match)node.childNodes[index].remove();current=match;}
   else {node.insertBefore(wanted.cloneNode(true),current);index++;continue;}
  }
  patchNode(current,wanted);index++;
 }
 while(node.childNodes.length>index)node.lastChild.remove();
 if(node.localName==="select"&&node.value!==next.value&&document.activeElement!==node)node.value=next.value;
}
export function updateHUD(root,markup,identity,localize){
 const next=root.cloneNode(false);next.innerHTML=markup;
 const incoming=next.querySelector(":scope > .commands")??[...next.children].find(e=>e.matches(".commands"));
 if(incoming){
  incoming.dataset.commandIdentity=identity;localize?.(incoming);
 }
 // The entire match shell uses stable semantic keys. In particular the
 // Atlas, dock, settings and forge buttons remain the exact same DOM nodes
 // while snapshots alter gold, hit points, counts or tower statistics.
 patchNode(root,next);
 return root.querySelector(":scope > .commands");
}
export function updateInspection(root,markup,localize){
 if(!root)return;
 const next=root.cloneNode(false);next.innerHTML=markup;localize?.(next);
 patchNode(root,next);
}
