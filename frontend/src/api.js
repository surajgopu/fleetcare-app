import Cookies from 'js-cookie'
export const BASE_URL=import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
export const apiUrl=path=>BASE_URL+path
export const getAccessToken=()=>Cookies.get('access')
export const getRefreshToken=()=>Cookies.get('refresh')
export function saveTokens({access,refresh}){Cookies.set('access',access,{expires:30,sameSite:'strict'});Cookies.set('refresh',refresh,{expires:30,sameSite:'strict'})}
export function clearTokens(){Cookies.remove('access');Cookies.remove('refresh')}
export function apiFetch(path,options={}){const token=getAccessToken();return fetch(apiUrl(path),{...options,headers:{'Content-Type':'application/json',...options.headers,...(token?{Authorization:`Bearer ${token}`}:{})}})}
export async function request(path,method='GET',body){const r=await apiFetch(path,{method,...(body!==undefined?{body:JSON.stringify(body)}:{})});const data=[204,205].includes(r.status)?null:await r.json();if(!r.ok)throw new Error(data?.detail||Object.entries(data||{}).map(([k,v])=>`${k}: ${v}`).join('; '));return data}
