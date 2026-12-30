# v1 契約と受け入れ条件

@dopamine-studio/schema は Project, Layer 型、projectSchema (Zod), createLayer(type:Layer['type']):Layer, duration(project:Project):number を公開する。全フィールド必須。未知キー、重複 layer id、非有限値、未知バージョンを拒否。配列順に合成し同一プロパティは同時刻に後のレイヤーを優先。無効トラックは再生しない。

Project = {schemaVersion:1,id:string,name:string,trigger:'click'|'success'|'error',effects:Layer[]} (0..24)
Layer = {id:string,name:string,enabled:boolean,startMs:number (0..10000),durationMs:number (50..5000)} & 以下の union。時間は整数。id は英数字と - _ で1..80字、名前1..80字。

- type:'motion', config:{property:'scale'|'x'|'y'|'rotate'|'opacity',keyframes:number[] (2..12, ±720, scale 0..4, opacity 0..1),easing:'linear'|'ease-in'|'ease-out'|'ease-in-out'}
- type:'particles', config:{count:1..160,speed:0..900 px/s,spreadDeg:0..360,directionDeg:-360..360 (0 right, -90 up),gravity:-1000..2000 px/s²,size:1..24,color:'#rrggbb',seed:0..2147483647,shape:'circle'|'square'|'star'} count,seed整数
- type:'glow', config:{color:'#rrggbb',blur:0..100,opacity:0..1}
- type:'sound', config:{frequency:80..2000,endFrequency:80..2000,volume:0..0.4,wave:'sine'|'triangle'|'square'}
- type:'counter', config:{from:number,to:number} ±1000000 整数。対象内の [data-counter] に表示。
