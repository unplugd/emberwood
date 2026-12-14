import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
export function database(){
 const db=new DatabaseSync(':memory:')
 for(const file of readdirSync('drizzle').sort())db.exec(readFileSync('drizzle/'+file,'utf8'))
 return {prepare(sql){const q=db.prepare(sql);return {bind(...args){return {first:()=>q.get(...args),run:()=>({meta:q.run(...args)})}}}}}
}
