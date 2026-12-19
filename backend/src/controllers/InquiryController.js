export class InquiryController {
 constructor(service){this.service=service}
 async create(req,res){
  try{await this.service.create(req.body);res.status(201).json({ok:true})}
  catch(error){if(error.status===400)return res.status(400).json({error:'invalid_inquiry'});console.error('Inquiry persistence failed');return res.status(503).json({error:'service_unavailable'});}
 }
}
