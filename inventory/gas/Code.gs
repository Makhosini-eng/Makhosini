/**
 * Private Inventory Google Apps Script backend.
 * Run setupInventory() as the spreadsheet owner before deployment.
 * Requests are accepted only from the Cloudflare Worker using HMAC-SHA256.
 * Sheets is the inventory system of record; LockService serializes writes.
 * Sheets has no multi-row SQL transactions. PROCESSING idempotency rows therefore
 * require administrative reconciliation if an Apps Script execution is interrupted.
 */
const SHEETS={
 Products:["tenantId","id","name","sku","barcode","description","minimum","stock","supplierId","archived","alertSent","createdAt","updatedAt"],
 Movements:["tenantId","id","requestId","type","productId","productName","quantity","stockBefore","stockAfter","note","reason","actorEmail","createdAt"],
 Suppliers:["tenantId","id","name","phone","email","notes","archived","createdAt","updatedAt"],
 Configuration:["key","value"],
 Reports:["tenantId","generatedAt","productId","productName","unitsSold"],
 AuditLog:["tenantId","id","requestId","actorEmail","actorRole","action","entityType","entityId","outcome","detailsJson","createdAt"],
 Idempotency:["tenantId","requestId","action","status","resultJson","createdAt","updatedAt"]
};
const LOCK_MS=20000,MAX_AGE=300;

/** Create and validate all required spreadsheet tabs. */
function onOpen(){
 SpreadsheetApp.getUi().createMenu("Inventory Admin")
  .addItem("Initialize staging inventory","setupInventory")
  .addItem("Reset inventory password","resetInventoryPassword")
  .addItem("Authorize low-stock email alerts","authorizeEmailAlerts")
  .addToUi();
}
/** Create and validate the staging tabs, then open a masked setup dialog. */
function setupInventory(){
 const ss=SpreadsheetApp.getActiveSpreadsheet();
 if(!ss)throw new Error("Bind this script to the inventory spreadsheet first.");
 Object.keys(SHEETS).forEach(name=>{
  let sh=ss.getSheetByName(name);if(!sh)sh=ss.insertSheet(name);
  const headers=SHEETS[name];
  if(sh.getLastRow()===0)sh.getRange(1,1,1,headers.length).setValues([headers]);
  else{
   const current=sh.getRange(1,1,1,headers.length).getDisplayValues()[0];
   headers.forEach((h,i)=>{if(current[i]!==h)throw new Error("Header mismatch in "+name+" column "+(i+1)+". No data was overwritten.");});
  }
  sh.setFrozenRows(1);
  sh.getRange(1,1,Math.max(sh.getLastRow(),1),headers.length).setNumberFormat("@");
 });
 const html=HtmlService.createHtmlOutput(`
  <html><head><base target="_top"><style>
  body{font:14px Arial,sans-serif;padding:18px;color:#202124}label{display:block;margin:14px 0 5px}
  input{box-sizing:border-box;width:100%;padding:10px;border:1px solid #bbb;border-radius:6px}
  button{margin-top:18px;padding:10px 16px;border:0;border-radius:6px;background:#1a73e8;color:white}
  #status{margin-top:12px;white-space:pre-wrap}
  </style></head><body>
  <h3>GREEN LINK TECH — staging setup</h3>
  <p>These settings apply only to this staging spreadsheet.</p>
  <form id="f">
   <label>Cloudflare D1 tenant ID</label><input name="tenantId" required value="dfbc9c87-0430-443f-93d8-0a3fffc20a30">
   <label>Inventory passphrase (minimum 12 characters)</label><input name="password" type="password" minlength="12" maxlength="256" autocomplete="new-password" required>
   <label>Low-stock alert email</label><input name="alertEmail" type="email" value="makhosinirichard4@gmail.com" required>
   <button id="submit" type="submit">Save staging configuration</button>
  </form><div id="status" role="status"></div>
  <script>
   document.getElementById("f").addEventListener("submit",function(e){
    e.preventDefault();const d=Object.fromEntries(new FormData(e.target).entries());
    document.getElementById("submit").disabled=true;document.getElementById("status").textContent="Saving...";
    google.script.run.withSuccessHandler(function(m){document.getElementById("status").textContent=m;document.getElementById("f").reset();})
     .withFailureHandler(function(err){document.getElementById("status").textContent=err.message;document.getElementById("submit").disabled=false;})
     .saveInitialConfig(d);
   });
  </script></body></html>`).setWidth(460).setHeight(500);
 SpreadsheetApp.getUi().showModalDialog(html,"Secure inventory setup");
 return "Staging tabs initialized. Complete the secure setup dialog.";
}
/** Store the owner-entered passphrase as a salted PBKDF2-style HMAC hash. */
function saveInitialConfig(data){
 const tenant=String(data&&data.tenantId||"").trim(),password=String(data&&data.password||""),email=String(data&&data.alertEmail||"").trim();
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tenant))throw new Error("Enter the valid staging tenant UUID.");
 if(password.length<12||password.length>256)throw new Error("Passphrase must be between 12 and 256 characters.");
 if(email.indexOf("@")<=0||email.lastIndexOf(".")<=email.indexOf("@")+1||email.indexOf(" ")!==-1)throw new Error("Enter a valid alert email.");
 const cfg=config_();
 if(cfg.TENANT_ID&&cfg.TENANT_ID!==tenant)throw new Error("A different tenant ID is already configured. No settings were changed.");
 if(cfg.ACCESS_HASH||cfg.ACCESS_SALT)throw new Error("An inventory password is already configured. Use the secure password reset action.");
 if(!cfg.TENANT_ID)setConfig_("TENANT_ID",tenant);
 const salt=Utilities.getUuid()+Utilities.getUuid();
 setConfig_("ACCESS_SALT",salt);setConfig_("ACCESS_HASH",hashPassword_(password,salt));
 if(!cfg.ALERT_EMAIL)setConfig_("ALERT_EMAIL",email);
 return "Staging configuration saved. The passphrase was hashed; it was not stored in plain text.";
}
function resetInventoryPassword(){
 const html=HtmlService.createHtmlOutput(`
  <html><head><base target="_top"><style>body{font:14px Arial;padding:18px}input{box-sizing:border-box;width:100%;padding:10px}button{margin-top:16px;padding:10px 16px}</style></head>
  <body><h3>Reset inventory passphrase</h3><form id="f">
  <label>New passphrase (minimum 12 characters)</label><input name="password" type="password" minlength="12" maxlength="256" autocomplete="new-password" required>
  <button id="b">Save new passphrase</button></form><p id="s"></p>
  <script>document.getElementById("f").addEventListener("submit",function(e){e.preventDefault();const d=Object.fromEntries(new FormData(e.target).entries());document.getElementById("b").disabled=true;
  google.script.run.withSuccessHandler(m=>{document.getElementById("s").textContent=m;e.target.reset();})
  .withFailureHandler(x=>{document.getElementById("s").textContent=x.message;document.getElementById("b").disabled=false;}).saveResetPassword(d);});</script></body></html>`).setWidth(420).setHeight(260);
 SpreadsheetApp.getUi().showModalDialog(html,"Reset inventory passphrase");
}
function saveResetPassword(data){
 const password=String(data&&data.password||"");
 if(password.length<12||password.length>256)throw new Error("Passphrase must be between 12 and 256 characters.");
 const salt=Utilities.getUuid()+Utilities.getUuid();
 setConfig_("ACCESS_SALT",salt);setConfig_("ACCESS_HASH",hashPassword_(password,salt));
 return "Inventory passphrase updated. Existing staging app sessions must be revoked separately if this is a live staging environment.";
}
function doGet(){return ContentService.createTextOutput("Private Inventory backend. Signed POST requests only.");}
function doPost(e){
 try{const req=verify_(e),result=dispatch_(req);return output_({ok:true,...result});}
 catch(err){console.error("Inventory request rejected: "+err.message);return output_({ok:false,error:String(err.message||"Request failed").slice(0,240)});}
}
function verify_(e){
 if(!e||!e.postData||!e.postData.contents)throw new Error("Missing request body.");
 const secret=PropertiesService.getScriptProperties().getProperty("INVENTORY_HMAC_SECRET");
 if(!secret||secret.length<32)throw new Error("Backend signing secret is not configured.");
 const envelope=JSON.parse(e.postData.contents),ts=String(envelope.ts||""),nonce=String(envelope.nonce||""),sig=String(envelope.sig||""),body=String(envelope.payload||"");
 if(!/^\d{10}$/.test(ts)||!/^[a-f0-9-]{20,80}$/i.test(nonce)||!sig||!body)throw new Error("Missing signed request metadata.");
 if(Math.abs(Math.floor(Date.now()/1000)-Number(ts))>MAX_AGE)throw new Error("Request timestamp expired.");
 const expected=Utilities.base64Encode(Utilities.computeHmacSha256Signature(ts+"."+nonce+"."+body,secret));
 if(!constantEqual_(expected,sig))throw new Error("Request signature is invalid.");
 const cache=CacheService.getScriptCache(),key="inv_nonce_"+nonce;if(cache.get(key))throw new Error("Request nonce has already been used.");cache.put(key,"1",MAX_AGE);
 const req=JSON.parse(body);if(!req||!req.tenantId||!req.actor||!req.data)throw new Error("Invalid signed request.");
 if(req.tenantId!==config_().TENANT_ID)throw new Error("Tenant boundary violation.");
 if(!["owner","admin","operator","viewer"].includes(req.actor.role)||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(req.actor.email||"")))throw new Error("Invalid actor identity.");
 return req;
}
function dispatch_(req){
 const a=String(req.action||""),d=req.data,actor=req.actor,tenant=req.tenantId;
 if(a==="verifyPassword"){role_(actor.role,["viewer","operator","admin","owner"]);return verifyPassword_(d);}
 if(["bootstrap","recentMovements","topProducts"].includes(a)){role_(actor.role,["viewer","operator","admin","owner"]);if(a==="bootstrap")return locked_(()=>bootstrap_(tenant));if(a==="recentMovements")return locked_(()=>({movements:recent_(tenant)}));return locked_(()=>({products:topProducts_(tenant)}));}
 const rid=String(d.requestId||"");if(!/^[A-Za-z0-9-]{16,100}$/.test(rid))throw new Error("A valid request ID is required.");
 if(["saveProduct","saveSupplier","createMovement"].includes(a))role_(actor.role,["operator","admin","owner"]);
 else if(["archiveProduct","archiveSupplier"].includes(a))role_(actor.role,["admin","owner"]);else throw new Error("Unknown action.");
 return locked_(()=>{
  const previous=findRequest_(tenant,rid);
  if(previous){if(previous.status==="COMPLETED")return{replayed:true,...JSON.parse(previous.resultJson||"{}")};throw new Error("This request is already processing or requires reconciliation. Retry only after an administrator checks the journal.");}
  beginRequest_(tenant,rid,a);
  try{
   let result;
   if(a==="saveProduct")result=saveProduct_(tenant,d);
   if(a==="saveSupplier")result=saveSupplier_(tenant,d);
   if(a==="createMovement")result=createMovement_(tenant,d,actor);
   if(a==="archiveProduct")result=archive_(tenant,"Products",d.id);
   if(a==="archiveSupplier")result=archive_(tenant,"Suppliers",d.id);
   const alert=result.alert||null;delete result.alert;
   audit_(tenant,rid,actor,a,entity_(a),result.id||d.productId||d.id||"","success",{result:result});
   completeRequest_(tenant,rid,result);SpreadsheetApp.flush();
   if(alert){if(sendAlert_(alert))markAlertSent_(tenant,alert.productId);else audit_(tenant,rid,actor,"lowStockEmailFailed","product",alert.productId,"error",{emailDelivery:"pending_retry"});}
   return result;
  }catch(err){audit_(tenant,rid,actor,a,entity_(a),d.id||d.productId||"","error",{message:err.message});throw err;}
 });
}
function bootstrap_(tenant){
 const allProducts=tenantRows_("Products",tenant).map(product_),products=allProducts.filter(p=>!p.archived),suppliers=tenantRows_("Suppliers",tenant).map(supplier_);
 const month=Utilities.formatDate(new Date(),Session.getScriptTimeZone(),"yyyy-MM"),moves=tenantRows_("Movements",tenant);
 const monthOut=moves.filter(r=>r[3]==="OUT"&&Utilities.formatDate(new Date(r[12]),Session.getScriptTimeZone(),"yyyy-MM")===month).reduce((s,r)=>s+Number(r[6]||0),0);
 const low=products.filter(p=>p.minimum>0&&p.stock<=p.minimum);
 return{products:allProducts,suppliers,dashboard:{productCount:products.length,units:products.reduce((s,p)=>s+p.stock,0),lowStock:low.length,monthOut,lowItems:low.map(p=>({id:p.id,name:p.name,stock:p.stock,minimum:p.minimum}))}};
}
function saveProduct_(tenant,d){
 const name=text_(d.name,120,true),minimum=int_(d.minimum,0,"Minimum stock"),sh=sheet_("Products"),rows=sh.getDataRange().getValues();let row=-1;
 if(d.id)for(let i=1;i<rows.length;i++)if(rows[i][0]===tenant&&rows[i][1]===String(d.id)){row=i+1;break;}
 const old=row>0?rows[row-1]:null,now=new Date().toISOString(),id=old?old[1]:Utilities.getUuid();
 const rec=[tenant,id,name,text_(d.sku,60,false),text_(d.barcode,120,false),text_(d.description,250,false),minimum,old?Number(old[7]):0,text_(d.supplierId,80,false),old?old[9]:false,old?old[10]:false,old?old[11]:now,now];
 if(row>0)sh.getRange(row,1,1,rec.length).setValues([rec.map(literal_)]);else sh.appendRow(rec.map(literal_));return{id};
}
function saveSupplier_(tenant,d){
 const sh=sheet_("Suppliers"),rows=sh.getDataRange().getValues();let row=-1;
 if(d.id)for(let i=1;i<rows.length;i++)if(rows[i][0]===tenant&&rows[i][1]===String(d.id)){row=i+1;break;}
 const old=row>0?rows[row-1]:null,now=new Date().toISOString(),id=old?old[1]:Utilities.getUuid();
 const rec=[tenant,id,text_(d.name,120,true),text_(d.phone,50,false),text_(d.email,120,false),text_(d.notes,250,false),old?old[6]:false,old?old[7]:now,now];
 if(row>0)sh.getRange(row,1,1,rec.length).setValues([rec.map(literal_)]);else sh.appendRow(rec.map(literal_));return{id};
}
function createMovement_(tenant,d,actor){
 const type=String(d.type||"");if(type!=="IN"&&type!=="OUT")throw new Error("Movement type must be IN or OUT.");
 const qty=int_(d.quantity,1,"Quantity"),sh=sheet_("Products"),rows=sh.getDataRange().getValues();let row=-1;
 for(let i=1;i<rows.length;i++)if(rows[i][0]===tenant&&rows[i][1]===String(d.productId)){row=i+1;break;}
 if(row<0)throw new Error("Product not found in this inventory.");const p=rows[row-1];if(bool_(p[9]))throw new Error("Archived products cannot receive movements.");
 const before=int_(p[7],0,"Current stock"),after=before+(type==="IN"?qty:-qty);if(after<0)throw new Error("Insufficient stock. Available: "+before+".");
 const min=int_(p[6],0,"Minimum stock"),isLow=min>0&&after<=min,crossed=min>0&&before>min&&after<=min,pending=String(p[10])==="PENDING",alert=(crossed||(isLow&&pending))?{productId:String(p[1]),name:String(p[2]),stock:after,minimum:min}:null;
 const reason=String(d.reason||"");
 const allowed=type==="OUT"?["SALE","INTERNAL_USE","DAMAGE","OTHER"]:["PURCHASE","CUSTOMER_RETURN","TRANSFER","OTHER"];
 if(!allowed.includes(reason))throw new Error("Select a valid movement reason.");
 sheet_("Movements").appendRow([tenant,Utilities.getUuid(),String(d.requestId),type,String(p[1]),String(p[2]),qty,before,after,text_(d.note,200,false),reason,actor.email,new Date().toISOString()].map(literal_));
 sh.getRange(row,8).setValue(after);
 if(min===0||!isLow)sh.getRange(row,11).setValue(false);else if(alert)sh.getRange(row,11).setValue("PENDING");
 return{stockBefore:before,stockAfter:after,alert};
}
function archive_(tenant,name,id){
 const sh=sheet_(name),rows=sh.getDataRange().getValues();for(let i=1;i<rows.length;i++)if(rows[i][0]===tenant&&rows[i][1]===String(id)){sh.getRange(i+1,name==="Products"?10:7).setValue(true);return{id:String(id)};}throw new Error("Record not found in this inventory.");
}
function recent_(tenant){return tenantRows_("Movements",tenant).slice(-100).reverse().map(r=>({date:String(r[12]),type:String(r[3]),productName:String(r[5]),quantity:Number(r[6]),reason:String(r[10]),user:String(r[11])}));}
function topProducts_(tenant){
 const sums={};tenantRows_("Movements",tenant).forEach(r=>{if(r[3]==="OUT"&&r[10]==="SALE"){const id=String(r[4]);if(!sums[id])sums[id]={id,name:String(r[5]),sold:0};sums[id].sold+=Number(r[6]||0);}});
 const report=Object.keys(sums).map(k=>sums[k]).sort((a,b)=>b.sold-a.sold),sh=sheet_("Reports"),rows=sh.getDataRange().getValues();
 for(let i=rows.length;i>=2;i--)if(rows[i-1][0]===tenant)sh.deleteRow(i);
 if(report.length)sh.getRange(sh.getLastRow()+1,1,report.length,5).setValues(report.map(r=>[tenant,new Date().toISOString(),r.id,r.name,r.sold].map(literal_)));return report;
}
function verifyPassword_(data){const password=String(data.password||"");if(!password||password.length>256)throw new Error("Inventory password is invalid.");const cfg=config_();if(!cfg.ACCESS_SALT||!cfg.ACCESS_HASH)throw new Error("Inventory password has not been configured.");return{passwordValid:constantEqual_(hashPassword_(password,cfg.ACCESS_SALT),cfg.ACCESS_HASH)};}
function hashPassword_(password,salt){
 const block=salt+"\x00\x00\x00\x01";
 let u=Utilities.computeHmacSha256Signature(block,password),derived=u.slice();
 for(let i=1;i<100000;i++){u=Utilities.computeHmacSha256Signature(u,password);for(let j=0;j<derived.length;j++)derived[j]=derived[j]^u[j];}
 return Utilities.base64Encode(derived);
}
function authorizeEmailAlerts(){const email=config_().ALERT_EMAIL;if(!email)throw new Error("Configure ALERT_EMAIL first.");return "Email alerts authorized. Remaining daily recipient quota: "+MailApp.getRemainingDailyQuota();}
function sendAlert_(a){const email=config_().ALERT_EMAIL;if(!email)return false;try{MailApp.sendEmail({to:email,subject:"Low stock alert: "+a.name,body:"The product crossed its minimum stock threshold.\n\nProduct: "+a.name+"\nCurrent stock: "+a.stock+"\nMinimum: "+a.minimum});return true;}catch(err){console.error("Email alert failed: "+err.message);return false;}}
function markAlertSent_(tenant,productId){const sh=sheet_("Products"),rows=sh.getDataRange().getValues();for(let i=1;i<rows.length;i++)if(rows[i][0]===tenant&&rows[i][1]===productId){sh.getRange(i+1,11).setValue(true);return;}}
function audit_(tenant,rid,actor,action,type,id,outcome,details){sheet_("AuditLog").appendRow([tenant,Utilities.getUuid(),rid,actor.email,actor.role,action,type,String(id),outcome,JSON.stringify(details||{}),new Date().toISOString()].map(literal_));}
function findRequest_(tenant,rid){const r=tenantRows_("Idempotency",tenant).find(x=>String(x[1])===rid);return r?{status:String(r[3]),resultJson:String(r[4]||"")}:null;}
function beginRequest_(tenant,rid,action){sheet_("Idempotency").appendRow([tenant,rid,action,"PROCESSING","",new Date().toISOString(),new Date().toISOString()].map(literal_));}
function completeRequest_(tenant,rid,result){const sh=sheet_("Idempotency"),r=sh.getDataRange().getValues();for(let i=1;i<r.length;i++)if(r[i][0]===tenant&&r[i][1]===rid){sh.getRange(i+1,4,1,4).setValues([["COMPLETED",JSON.stringify(result),r[i][5],new Date().toISOString()]]);return;}throw new Error("Idempotency journal entry disappeared.");}
function tenantRows_(name,tenant){const sh=sheet_(name);if(sh.getLastRow()<2)return[];return sh.getRange(2,1,sh.getLastRow()-1,SHEETS[name].length).getValues().filter(r=>r[0]===tenant);}
function product_(r){return{id:String(r[1]),name:String(r[2]),sku:String(r[3]||""),barcode:String(r[4]||""),description:String(r[5]||""),minimum:Number(r[6]||0),stock:Number(r[7]||0),supplierId:String(r[8]||""),archived:bool_(r[9])};}
function supplier_(r){return{id:String(r[1]),name:String(r[2]),phone:String(r[3]||""),email:String(r[4]||""),notes:String(r[5]||""),archived:bool_(r[6])};}
function entity_(a){return a.toLowerCase().includes("supplier")?"supplier":a.toLowerCase().includes("product")?"product":"movement";}
function role_(r,allowed){if(!allowed.includes(r))throw new Error("Insufficient permissions.");}
function sheet_(n){const s=SpreadsheetApp.getActive().getSheetByName(n);if(!s)throw new Error("Missing sheet "+n+". Run setupInventory().");return s;}
function config_(){const r=sheet_("Configuration").getDataRange().getValues(),o={};for(let i=1;i<r.length;i++)o[String(r[i][0])]=String(r[i][1]);return o;}
function setConfig_(k,v){const s=sheet_("Configuration"),r=s.getDataRange().getValues();for(let i=1;i<r.length;i++)if(r[i][0]===k){s.getRange(i+1,2).setValue(literal_(String(v)));return;}s.appendRow([literal_(k),literal_(String(v))]);}
function locked_(fn){const l=LockService.getScriptLock();if(!l.tryLock(LOCK_MS))throw new Error("Inventory is busy. Retry with the same request ID.");try{return fn();}finally{l.releaseLock();}}
function int_(v,min,label){const n=Number(v);if(!Number.isSafeInteger(n)||n<min)throw new Error(label+" must be a whole number "+(min===0?"of zero or more":"greater than zero")+".");return n;}
function text_(v,max,required){const s=String(v??"").trim();if(required&&!s)throw new Error("A required field is missing.");if(s.length>max)throw new Error("Text exceeds the maximum length of "+max+".");return s;}
function literal_(v){return typeof v==="string"&&/^[=+\-@\t\r]/.test(v)?"'"+v:v;}
function bool_(v){return v===true||String(v).toLowerCase()==="true";}
function constantEqual_(a,b){if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
function output_(v){return ContentService.createTextOutput(JSON.stringify(v)).setMimeType(ContentService.MimeType.JSON);}
