const validServices=new Set(['product','design','engineering']);
export class InquiryService {
 constructor(repository){this.repository=repository}
 async create(body){
  const fail=()=>{const error=new Error('Invalid inquiry');error.status=400;throw error};
  if(!body||!['name','email','message'].every(k=>typeof body[k]==='string'))fail();
  const {name,email,message}=Object.fromEntries(['name','email','message'].map(k=>[k,body[k].trim()]));
  const service=body.service ?? null;
  if([name,email,message].some(v=>v.includes('\0'))||!name||name.length>100||!email||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!message||message.length>3000||(service!==null&&!validServices.has(service)))fail();
  await this.repository.create({name,email,message,service});
 }
}
