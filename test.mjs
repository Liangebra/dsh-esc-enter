import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
function fixture(native) {
  let apply, render, key, cleanup, cancelled = 0, sent = 0
  const root = { dataset: {conversationSession:'a'}, ownerDocument:{querySelector:()=>null},
    addEventListener(_,fn){ key=fn }, removeEventListener(_,fn){ if(key===fn) key=null } }
  const react = { useRef: x=>({current:x===null?{closest:()=>root}:x}),
    useEffect: fn=>{cleanup=fn()}, createElement:(tag,props,...children)=>({props,children}) }
  const services = { shortcuts:native?{observeFixedInput(){}}:null,
    slots:{inject:(_,fn)=>fn(),register:(_,fn)=>{render=fn}},
    sessions:{binding:()=>({session:{cancel(){cancelled++}}})} }
  const window={__ModuleLoader__:{load:m=>{apply=m.factory(()=>react).apply}}}
  vm.runInNewContext(readFileSync('lib/client.js','utf8'),{window,console})
  apply({get:k=>services[k]})
  return {render, counts:()=>[cancelled,sent], cleanup:()=>cleanup(),
    draw:(running=true)=>render({sessionId:'a',session:{running},input:{draft:'ok'},inputActions:{submit(){sent++}}}),
    press:(extra={})=>key?.({key:'Escape',target:{closest:s=>s==='[data-conversation-session]'?root:null},preventDefault(){},...extra})}
}
test('native shortcuts own Esc and controls',()=>assert.equal(fixture(true).render,undefined))
test('idle dock is empty',()=>assert.equal(fixture(false).draw(false),null))
test('scoped Escape, no repeats or IME, disposal',()=>{
  const f=fixture(false); f.draw()
  for(const e of [{repeat:true},{target:null},{isComposing:true},{ctrlKey:true},{defaultPrevented:true}]) f.press(e)
  assert.deepEqual(f.counts(),[0,0]); f.press(); f.press(); f.cleanup(); f.press()
  assert.deepEqual(f.counts(),[1,0])
})
test('append and stop are separate actions',async()=>{
  const f=fixture(false), buttons=f.draw().children
  buttons[0].props.onClick(); await Promise.resolve(); buttons[2].props.onClick()
  assert.deepEqual(f.counts(),[1,1])
})
