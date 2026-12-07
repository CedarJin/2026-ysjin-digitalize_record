'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('src/food_record_digitizer/static/app.js','utf8');
const unknown=()=>({raw:null,normalized:null,missing_reason:'not_recorded',evidence:[],inherited_from:null});
const val=normalized=>({...unknown(),normalized,missing_reason:null});
const food=(item_id,name)=>({item_id,event_id:'meal',description:val(name),amount:val('10'),unit:val('g'),quantity:10,quantity_max:null,notes:'',evidence:[{region:item_id}],ingredients:[]});
const S={content:{items:[food('bread','Bread'),food('flour','Flour'),food('milk','Milk')],events:[{event_id:'meal'}]},dateSelected:new Set(),undoStack:[],redoStack:[]};
const elements={},listeners={};let cards=[],handles=[],ingredients=[],renders=0,isEditable=true;
function element(dataset={}){return {dataset,hidden:false,open:false,value:'',classList:{add(){},remove(){}},addEventListener(){},setAttribute(){this.open=true;},getBoundingClientRect:()=>({top:0,height:100}),focus(){this.focused=true;},select(){this.selected=true;},querySelector(){return this.recipe;}};}
const selectors={'[data-drag-food]':()=>handles,'[data-drag-ingredient]':()=>ingredients,'details.item':()=>cards};
const document={querySelectorAll:key=>selectors[key]?.()||[],querySelector:key=>key==='dialog[open]'?null:elements[key],addEventListener:(key,handler)=>listeners[key]=handler};
for(const id of ['#food-find','#food-find-count','#undo-edit','#redo-edit','#separate-drop','#editor'])elements[id]=element();
const ctx=vm.createContext({S,unknown,clone:structuredClone,document,$:key=>elements[key],editable:()=>isEditable,renderEditor:()=>renders++,changed:()=>ctx.recordUndo(),toast:message=>{throw Error(message);},revealFood:()=>{}});
vm.runInContext(source.slice(source.indexOf('function foodName('),source.indexOf('\nfunction at(')),ctx);
vm.runInContext(source.slice(source.indexOf('function recordUndo('),source.indexOf('\nfunction evidenceDialog(')),ctx);
function bind(){cards=S.content.items.map((_,i)=>{const el=element({itemIndex:String(i)});el.recipe=element();return el;});handles=S.content.items.map((_,i)=>element({dragFood:String(i)}));ingredients=S.content.items.flatMap((x,i)=>x.ingredients.map((_,j)=>element({dragIngredient:`${i},${j}`})));ctx.bindFoodInteractions();}
function event(y=1){return {clientY:y,target:{closest:()=>null},dataTransfer:{setData(){}},preventDefault(){this.prevented=true;},stopPropagation(){}};}
ctx.recordUndo();bind();
S.dateSelected=new Set(['flour','milk']);handles[1].ondragstart(event());cards[0].recipe.ondrop(event());
assert.equal(S.content.items.length,1);assert.equal(S.content.items[0].ingredients.length,2);assert.equal(S.content.items[0].ingredients[0].evidence[0].region,'flour');
ctx.undoEdit();assert.equal(S.content.items.length,3);ctx.undoEdit(true);assert.equal(S.content.items.length,1);
bind();ingredients[0].ondragstart(event());elements['#separate-drop'].ondrop(event());
assert.equal(S.content.items.length,2);assert.equal(S.content.items[1].amount.normalized,null);assert.match(S.content.items[1].notes,/10 g/);
ctx.undoEdit();assert.equal(S.content.items[0].ingredients.length,2);
bind();elements['#food-find'].oninput({target:{value:'MILK'}});assert.equal(cards[0].hidden,false);assert.equal(cards[0].open,true);assert.equal(cards[0].recipe.open,true);assert.equal(elements['#food-find-count'].textContent,'1 matching foods');
elements['#food-find'].oninput({target:{value:'missing'}});assert.equal(cards[0].hidden,true);
ctx.undoEdit();S.foodSearch='';bind();S.dateSelected=new Set();handles[0].ondragstart(event());cards[2].ondrop(event(99));assert.deepEqual(S.content.items.map(x=>x.item_id),['flour','milk','bread']);
const undo=event();Object.assign(undo,{metaKey:true,key:'z'});listeners.keydown(undo);assert.equal(undo.prevented,true);assert.deepEqual(S.content.items.map(x=>x.item_id),['bread','flour','milk']);
const find=event();Object.assign(find,{ctrlKey:true,key:'f'});S.tab='items';listeners.keydown(find);assert.equal(find.prevented,true);assert.equal(elements['#food-find'].focused,true);
isEditable=false;bind();const count=renders;ctx.undoEdit();assert.equal(renders,count);
assert.equal(ctx.foodNamePath({food_name:unknown(),description:val('Bread')},'item'),'item.description');
assert.equal(ctx.foodNamePath({food_name:unknown(),description:unknown()},'item'),'item.food_name');
console.log('DOM event handlers: multi-food drag into recipe, drag out, search, append reorder, Cmd-Z, Ctrl-F, read-only guard and field selection passed');
