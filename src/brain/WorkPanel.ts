import './work.css';
import {PROJECTS,REGIONS,projectsIn,type Project,type RegionId} from './projects';

const SPINE='/spine/Spine.dc.html';
const el=<K extends keyof HTMLElementTagNameMap>(tag:K,className='',text=''):HTMLElementTagNameMap[K]=>{
  const node=document.createElement(tag);if(className)node.className=className;if(text)node.textContent=text;return node;
};
const pairs=(items:[string,string][],className:string):HTMLElement=>{
  const list=el('dl',className);
  for(const [term,value] of items){const row=el('div');row.append(el('dt','',term),el('dd','',value));list.append(row);}
  return list;
};

function article(project:Project):HTMLElement{
  const node=el('article','work-item');node.id=`work-${project.id}`;
  const head=el('header');
  if(project.logo){const logo=el('img');logo.src=project.logo;logo.alt='';logo.width=logo.height=56;head.append(logo);}
  const names=el('div'),meta=el('p','work-meta');
  meta.append(el('span','',project.kicker),el('time','',project.dates));
  names.append(meta,el('h3','',project.title),el('p','work-org',project.org));head.append(names);
  node.append(head,pairs(project.facts,'work-facts'));
  const [lead,...rest]=project.summary;node.append(el('p','work-lead',lead));
  if(project.photo){
    const figure=el('figure','work-photo'),image=el('img');
    image.src=project.photo.image;image.alt=project.photo.alt;image.width=project.photo.width;image.height=project.photo.height;
    figure.append(image,el('figcaption','',project.photo.caption));node.append(figure);
  }
  if(project.stats)node.append(pairs(project.stats,'work-stats'));
  for(const text of rest)node.append(el('p','work-text',text));
  if(project.points.length){
    const list=el('ol','work-points');
    for(const [title,text] of project.points){const item=el('li');item.append(el('h4','',title),el('p','',text));list.append(item);}
    node.append(list);
  }
  if(project.gallery){
    const gallery=el('div','work-gallery');
    for(const photo of project.gallery){
      const figure=el('figure'),link=el('a'),image=el('img');
      link.href=photo.image;link.target='_blank';link.rel='noopener';
      image.src=photo.image;image.alt=photo.alt;image.loading='lazy';image.decoding='async';
      link.append(image);figure.append(link,el('figcaption','',photo.caption));gallery.append(figure);
    }
    node.append(gallery);
  }
  if(project.certificate){
    const figure=el('figure','work-certificate'),link=el('a'),image=el('img');
    link.href=project.certificate.href;link.target='_blank';link.rel='noopener';
    image.src=project.certificate.image;image.alt=project.certificate.alt;image.loading='lazy';
    link.append(image);figure.append(link,el('figcaption','','View full certificate ↗'));node.append(figure);
  }
  if(project.courses){
    const list=el('ol','work-courses');for(const course of project.courses)list.append(el('li','',course));
    node.append(el('h4','work-sub','Courses'),list);
  }
  const tags=el('ul','work-tags');for(const tag of project.tags)tags.append(el('li','',tag));node.append(tags);
  if(project.links.length){
    const links=el('p','work-links');
    for(const {label,href} of project.links){const link=el('a','',`${label} ↗`);link.href=href;link.target='_blank';link.rel='noopener';links.append(link);}
    node.append(links);
  }
  return node;
}

/** The clubs, roles and highlights behind each region, in a panel beside the brain. */
export class WorkPanel{
  private panel=el('aside','work-panel');private kicker=el('p','eyebrow');private title=el('h2');private note=el('p','work-note');private body=el('div','work-body');
  private opener:HTMLElement|null=null;private shown=false;
  /** Which chapter it was opened from. */
  place:'brain'|'eye'='brain';
  constructor(private hero:HTMLElement,private onClose:()=>void){
    this.panel.id='work-panel';this.panel.setAttribute('aria-labelledby','work-title');this.panel.dataset.keepout='';this.panel.inert=true;
    this.title.id='work-title';this.title.tabIndex=-1;
    const close=el('button','work-close','×');close.type='button';close.setAttribute('aria-label','Close');close.addEventListener('click',()=>this.close());
    const head=el('header','work-head'),names=el('div');names.append(this.kicker,this.title,this.note);head.append(names,close);
    this.body.tabIndex=0;this.body.setAttribute('role','region');this.body.setAttribute('aria-labelledby','work-title');
    this.panel.append(head,this.body);hero.append(this.panel);this.draggable(head);
  }
  /** The header follows a finger: pull the sheet down, or the side panel right, to put it away. */
  private draggable(head:HTMLElement):void{
    let from:{x:number;y:number;time:number}|null=null,pulled=0;
    const sheet=():boolean=>innerWidth<=900,reset=():void=>{from=null;pulled=0;this.panel.style.transition=this.panel.style.transform='';};
    head.addEventListener('pointerdown',event=>{if(event.pointerType!=='mouse'&&event.isPrimary&&!(event.target as Element).closest('button'))from={x:event.clientX,y:event.clientY,time:event.timeStamp};});
    head.addEventListener('pointermove',event=>{
      if(!from||!event.isPrimary)return;
      pulled=Math.max(0,sheet()?event.clientY-from.y:event.clientX-from.x);
      this.panel.style.transition='none';this.panel.style.transform=sheet()?`translateY(${pulled}px)`:`translateX(${pulled}px)`;
    });
    head.addEventListener('pointerup',event=>{
      if(!from||!event.isPrimary)return;
      const away=pulled>110||(pulled>30&&pulled/Math.max(1,event.timeStamp-from.time)>.5);reset();if(away)this.close();
    });
    head.addEventListener('pointercancel',reset);
  }
  get isOpen():boolean{return this.shown;}
  openRegion(id:RegionId):void{
    this.place='brain';
    const region=REGIONS[id],entries=projectsIn(id);
    this.fill(`${region.label} · ${entries.length} ${entries.length===1?'entry':'entries'}`,region.theme,region.note,entries);
    if(id==='cerebellum'){
      const more=el('a','work-more');more.href=SPINE;
      more.append(el('strong','','See the builds on the spine ↓'),el('span','','Got Your Back, disaster classification, acne recognition and a GPT from scratch.'));
      this.body.append(more);
    }
  }
  openHighlight(id:string):void{
    this.place='eye';
    const project=PROJECTS.find(item=>item.id===id);if(project)this.fill(project.kicker,project.badge?.[0]??project.title,'',[project]);
  }
  private fill(kicker:string,title:string,note:string,projects:Project[]):void{
    if(!this.shown)this.opener=document.activeElement as HTMLElement|null;
    this.kicker.textContent=kicker;this.title.textContent=title;this.note.textContent=note;this.note.hidden=!note;
    this.body.replaceChildren(...projects.map(article));this.body.scrollTop=0;
    this.shown=true;this.panel.inert=false;this.hero.dataset.work='open';
    this.title.focus({preventScroll:true});
  }
  close(restoreFocus=true):void{
    if(!this.shown)return;
    const held=this.panel.contains(document.activeElement);
    this.shown=false;this.panel.inert=true;delete this.hero.dataset.work;this.onClose();
    if(restoreFocus&&held&&this.opener?.isConnected)this.opener.focus({preventScroll:true});
  }
  dispose():void{this.panel.remove();}
}
