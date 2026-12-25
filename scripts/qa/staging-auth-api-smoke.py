# Staging only: invoke with JSON on stdin: id, email, password, key (publishable key).
# Use only a disposable synthetic account. Do not run against production or actual members.
# Test creates a deletion request; operator must clean up the exact synthetic account, including sessions, afterwards. Never commit credentials.
import base64,json,sys,urllib.request,urllib.parse,urllib.error
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs): return None
class Response:
 def __init__(self,r): self.status_code=r.code; self.text=r.read().decode('utf8','replace')
 def json(self): return json.loads(self.text)
class Requests:
 @staticmethod
 def request(method,url,headers=None,timeout=25,params=None,cookies=None,allow_redirects=True,**kw):
  headers=dict(headers or {})
  if params: url+=('&' if '?' in url else '?')+urllib.parse.urlencode(params)
  if cookies: headers['Cookie']='; '.join(k+'='+v for k,v in cookies.items())
  data=json.dumps(kw['json']).encode() if 'json' in kw else None
  req=urllib.request.Request(url,data=data,headers=headers,method=method)
  opener=urllib.request.build_opener() if allow_redirects else urllib.request.build_opener(NoRedirect())
  try: return Response(opener.open(req,timeout=timeout))
  except urllib.error.HTTPError as e: return Response(e)
 @staticmethod
 def get(url,**kw): return Requests.request('GET',url,**kw)
requests=Requests()
cfg=json.loads(sys.stdin.readline()); U='https://jashoktbjmrfjxgpuooz.supabase.co'; W='https://undef-ned-athletics-online-coaching-staging.up.railway.app'
base={'apikey':cfg['key'],'Content-Type':'application/json'}; auth=None; session=None
def verify(name,cond,status=None):
 print(('PASS' if cond else 'FAIL')+' '+name+(' HTTP '+str(status) if status is not None else ''),flush=True)
 if not cond: raise AssertionError(name)
def call(method,path,headers=None,**kw):
 return requests.request(method,U+path,headers=headers or base,timeout=25,**kw)
try:
 r=call('POST','/auth/v1/token?grant_type=password',json={'email':cfg['email'],'password':'invalid-test-password-123!'})
 verify('invalid password rejected',r.status_code in (400,401),r.status_code)
 r=call('POST','/auth/v1/token?grant_type=password',json={'email':cfg['email'],'password':cfg['password']})
 verify('real password login',r.status_code==200,r.status_code)
 session=r.json(); auth={**base,'Authorization':'Bearer '+session['access_token']}
 r=call('GET','/auth/v1/user',headers=auth)
 verify('authenticated identity',r.status_code==200 and r.json().get('id')==cfg['id'],r.status_code)
 r=call('GET','/rest/v1/profiles',headers=auth,params={'id':'eq.'+cfg['id'],'select':'id,role'})
 verify('own athlete profile API',r.status_code==200 and r.json()==[{'id':cfg['id'],'role':'athlete'}],r.status_code)
 raw='base64-'+base64.urlsafe_b64encode(json.dumps(session,separators=(',',':')).encode()).decode().rstrip('=')
 cookies={'sb-jashoktbjmrfjxgpuooz-auth-token':raw} if len(raw)<=3180 else {'sb-jashoktbjmrfjxgpuooz-auth-token.'+str(i//3180):raw[i:i+3180] for i in range(0,len(raw),3180)}
 r=requests.get(W+'/account-deletion',cookies=cookies,timeout=30,allow_redirects=False)
 verify('authenticated SSR account deletion page',r.status_code==200 and 'Silme talebi oluştur' in r.text and 'Test hesabınla giriş yap' not in r.text,r.status_code)
 r=requests.get(W+'/dashboard',cookies=cookies,timeout=30,allow_redirects=False)
 verify('authenticated SSR dashboard',r.status_code==200,r.status_code)
 h={**auth,'Prefer':'return=representation'}
 r=call('POST','/rest/v1/ua_account_deletion_requests?select=id,status,requested_at',headers=h,json={'user_id':cfg['id']})
 verify('create own deletion request via real REST API',r.status_code==201 and r.json()[0]['status']=='pending',r.status_code)
 r=call('GET','/rest/v1/ua_account_deletion_requests',headers=auth,params={'user_id':'eq.'+cfg['id'],'select':'status'})
 verify('read pending request',r.status_code==200 and r.json()==[{'status':'pending'}],r.status_code)
 r=call('POST','/rest/v1/ua_account_deletion_requests',headers=auth,json={'user_id':cfg['id']})
 verify('duplicate pending request rejected',r.status_code==409,r.status_code)
 r=call('PATCH','/rest/v1/ua_account_deletion_requests',headers=auth,params={'user_id':'eq.'+cfg['id']},json={'status':'completed'})
 verify('user cannot forge resolution',r.status_code in (401,403),r.status_code)
 r=call('POST','/auth/v1/logout?scope=local',headers=auth)
 verify('real logout',r.status_code in (200,204),r.status_code)
 r=call('POST','/auth/v1/token?grant_type=refresh_token',json={'refresh_token':session['refresh_token']})
 verify('revoked refresh token rejected',r.status_code in (400,401,403),r.status_code)
except Exception as e:
 print('STOP',type(e).__name__,flush=True)
 sys.exit(1)
finally:
 if auth:
  try:call('POST','/auth/v1/logout?scope=local',headers=auth)
  except Exception:pass
