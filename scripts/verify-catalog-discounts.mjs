import dotenv from 'dotenv';
import postgres from 'postgres';
dotenv.config({path:'.env.local',quiet:true});
const sql=postgres(process.env.DATABASE_URL,{prepare:false,max:1,connect_timeout:5});
try {
 const result=await sql.begin('read only',async tx=>{
  const [rules]=await tx`SELECT count(*)::int AS total,count(*) FILTER (WHERE enabled)::int AS active FROM public.catalog_discounts`;
  const products=await tx`SELECT type::text AS kind,slug,name,equipment_type::text AS category,filters FROM public.products
    UNION ALL SELECT 'accessory',slug,name,category,ARRAY[]::text[] FROM public.accessory_products`;
  const [access]=await tx`SELECT has_table_privilege('anon','public.catalog_discounts','SELECT') AS anon_read,has_table_privilege('authenticated','public.catalog_discounts','UPDATE') AS customer_write`;
  if(access.anon_read || access.customer_write) throw new Error('Discount table permissions are too broad');
  return {rules,products:products.length,categories:new Set(products.flatMap(p=>p.kind==='coffee'?p.filters.map(f=>`coffee:${f}`):p.category?[`${p.kind}:${p.category}`]:[])).size,publicTableAccess:false};
 });
 console.log(JSON.stringify(result));
} finally {await sql.end();}
