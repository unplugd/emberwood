// Only the signed app exposes these handlers. The desktop build uses same-origin HTTP.
const device=(()=>{
 const native=location.protocol==='file:'?window.webkit?.messageHandlers:null
 const invite=code=>(native?'https://emberwood-whisper-kr.workspace-388863.chatgpt.site/':location.origin+location.pathname)+'#party='+code
 const copy=text=>native?native.copy.postMessage(text):navigator.clipboard.writeText(text)
 function historyCode(code){
  if(!native)history.replaceState(null,'',code?invite(code):location.pathname+location.search)
 }
 async function request(data,signal){
  const body=JSON.stringify(data)
  if(!native)return fetch('/api/party',{method:'POST',keepalive:!signal,headers:{'Content-Type':'application/json'},body,signal})
  const {status,body:text}=await native.party.postMessage(body)
  if(signal?.aborted)throw new Error('파티 응답 시간 초과')
  return new Response(text,{status,headers:{'Content-Type':'application/json'}})
 }
 return {invite,copy,historyCode,request}
})()
