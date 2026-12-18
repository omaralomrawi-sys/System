import sys,json,pdfplumber
f=sys.argv[1];out=[]
with pdfplumber.open(f) as pdf:
    for p in pdf.pages:
        out.append({'w_mm':float(p.width)*25.4/72,'h_mm':float(p.height)*25.4/72,
          'imgs':[{'x':i['x0']*25.4/72,'y':i['top']*25.4/72,'w':(i['x1']-i['x0'])*25.4/72,'h':(i['bottom']-i['top'])*25.4/72,'pw':i['srcsize'][0],'ph':i['srcsize'][1]} for i in p.images]})
print(json.dumps(out))
