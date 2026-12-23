"""The narrator. Lines go to the speech service with no names in them; usage: voice.py OUTDIR"""
import base64,json,os,sys,urllib.request
LINES=['天，早就该亮了。','海水倒流，钟楼停摆。','有东西，吞掉了黎明。','而有人，应声而来。','一个人，挡不住黑日。','那就，一起上。','天不亮——','就把它，打亮。','天亮之前，并肩一战。','第十三声，钟鸣。']
HOW='用低沉、沙哑、缓慢的史诗电影预告片旁白语气，压着嗓子说，情绪克制而有力量'
out=sys.argv[1];os.makedirs(out,exist_ok=True)
for i,text in enumerate(LINES):
    body={'user':{'uid':'1'},'req_params':{'text':text,'speaker':'zh_male_m191_uranus_bigtts','audio_params':{'format':'mp3','sample_rate':24000,'speech_rate':-12},'additions':json.dumps({'context_texts':[HOW]},ensure_ascii=False)}}
    q=urllib.request.Request('https://openspeech.bytedance.com/api/v3/tts/unidirectional',json.dumps(body).encode(),{'Content-Type':'application/json','X-Api-Resource-Id':'seed-tts-2.0','X-Api-Request-Id':'1'})
    raw=urllib.request.urlopen(q,timeout=50).read().decode();data=b'';at=0;d=json.JSONDecoder()
    while at<len(raw):
        while at<len(raw) and raw[at].isspace():at+=1
        if at>=len(raw):break
        o,at=d.raw_decode(raw,at);data+=base64.b64decode(o.get('data') or '')
        if o.get('code') not in (0,20000000,None):print(o)
    open(f'{out}/n{i}.mp3','wb').write(data);print(i,text,len(data))
