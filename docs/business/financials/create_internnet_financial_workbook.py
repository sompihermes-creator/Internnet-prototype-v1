import os, json
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill, Border, Side, Alignment
from openpyxl.utils import get_column_letter
from openpyxl.chart import LineChart, BarChart, Reference

OUT_DIR = '/Users/martinjostad/Desktop/Internnet/app/internnet-mvp/docs/business/financials'
OUT_PATH = os.path.join(OUT_DIR, 'Internnet_startup_regnskap_budsjett_cashflow_DCF_2026.xlsx')
os.makedirs(OUT_DIR, exist_ok=True)

wb = Workbook()
ws = wb.active
ws.title = 'README'
GREEN='00B050'; DARK='111111'; LIGHT_GREEN='E2F0D9'; LIGHT_GREY='F2F2F2'; YELLOW='FFF2CC'; WHITE='FFFFFF'
thin=Side(style='thin', color='CCCCCC')
border=Border(left=thin,right=thin,top=thin,bottom=thin)

def title(ws, text, rng='A1:H1'):
    ws['A1']=text; ws.merge_cells(rng)
    ws['A1'].font=Font(size=18,bold=True,color=WHITE)
    ws['A1'].fill=PatternFill('solid', fgColor=DARK)

def header(cells, fill=DARK):
    for c in cells:
        c.font=Font(bold=True,color=WHITE)
        c.fill=PatternFill('solid', fgColor=fill)
        c.border=border
        c.alignment=Alignment(horizontal='center', vertical='center', wrap_text=True)

def table(ws, min_row, max_row, min_col, max_col):
    for row in ws.iter_rows(min_row=min_row,max_row=max_row,min_col=min_col,max_col=max_col):
        for c in row:
            c.border=border
            c.alignment=Alignment(vertical='top', wrap_text=True)

def widths(ws, d):
    for k,v in d.items(): ws.column_dimensions[k].width=v

def money(ws, cols, start, end):
    for col in cols:
        for r in range(start,end+1):
            ws[f'{col}{r}'].number_format = '#,##0 "NOK";[Red]-#,##0 "NOK"'

def pct(ws, cols, start, end):
    for col in cols:
        for r in range(start,end+1): ws[f'{col}{r}'].number_format='0.0%'

# README
ws=wb['README']; title(ws, 'Intern’net — lokalt startup-regnskap, budsjett, cashflow og DCF', 'A1:H1')
ws.append(['Felt','Innhold']); header(ws[2])
for row in [
    ('Opprettet','2026-04-30 20:51 CEST'),
    ('Kildegrunnlag','Telegram-forretningsutviklingschat + lokale businessdocs i docs/business.'),
    ('Presisering','Dette er et prosjektregnskap/budsjett og finansiell modell, ikke bokført historisk regnskap. Tallene må erstattes med faktiske bilag når selskapet har drift.'),
    ('Strategisk tese','B2C validerer bruk, men finansierer neppe selskapet alene. År 1 bør drives av campuspiloter + employer campaigns med lav fast burn.'),
    ('Filer brukt','business-plan, year-1-financial-model, campus-pilot-sales-kit, employer-campaign-roi-kit og year-1-revenue-roadmap.'),
    ('Bruk','Endre gule input-celler i Forutsetninger. Se Dashboard, Basemodell, 1M-plan, DCF, Unit economics, Pipeline og KPIer.')]:
    ws.append(row)
table(ws,2,8,1,2); widths(ws, {'A':24,'B':120}); ws.freeze_panes='A3'

# Forutsetninger
ws=wb.create_sheet('Forutsetninger'); title(ws,'Forutsetninger — endre gule input-celler','A1:F1')
ws.append(['Kategori','Variabel','Verdi','Enhet','Kommentar','Kilde/rasjonale']); header(ws[2])
assumptions=[
('B2C','Gratis til betalt konvertering',0.05,'%','Aktive/waitlist-brukere som blir betalende','Tidlig antakelse'),
('B2C','Student/Pro månedlig pris',149,'NOK/mnd','Lav terskel; test mot 99/249','Business plan'),
('B2C','90-dagers pakke pris',599,'NOK','Tidsavgrenset jobbsøkerpakke','Business plan'),
('B2C','Andel månedlig abonnement',0.65,'%','Resten kjøper 90-dagers pakke','Finansiell modell'),
('B2C','Andel 90-dagers pakke',0.35,'%','Kontantinntekt ikke periodisert','Finansiell modell'),
('B2C','Månedlig churn abonnement',0.25,'%','Jobbsøking er episodisk','Finansiell modell'),
('COGS','LLM/hosting per aktiv bruker',8,'NOK/mnd','Proxy for lokal/hostet AI/infra','Finansiell modell'),
('COGS','Basisinfra',1500,'NOK/mnd','Hosting, domene, verktøy minimum','Finansiell modell'),
('COGS','Operasjonell timekost',600,'NOK/time','Intern/kontraktørkost','Campus/employer kits'),
('Salg','Campus Mini Sprint pris',25000,'NOK','1 workshop + 8 uker + enkel rapport','Campus kit'),
('Salg','Campus Application Sprint pris',50000,'NOK','6–8 uker, rapport, workshop','Revenue roadmap'),
('Salg','Faculty Pilot pris',60000,'NOK','Sterkere pilotpakke','Campus kit/year-1 model'),
('Salg','University Sprint pris',150000,'NOK','Opptil 1000 studenter','Campus kit'),
('Salg','Employer Proof Sprint pris',35000,'NOK','4 uker, 1–3 roller, webinar, rapport','Employer kit'),
('Salg','Employer Campaign Booster pris',60000,'NOK','Tidlig kampanjepris','Revenue roadmap'),
('Salg','Graduate Campaign pris',75000,'NOK','8 uker, rapport, campus-distribusjon','Employer kit'),
('Salg','Career Fair Copilot pris',50000,'NOK','Eventdrevet pakke','Revenue roadmap'),
('Salg','Insight report pris',25000,'NOK','Anonymisert rapport/add-on','Revenue roadmap'),
('Finans','Årlig diskonteringsrente',0.25,'%','Høy startup-risiko / tidlig fase','Modellantakelse'),
('Finans','Start kontantbeholdning',0,'NOK','Sett inn faktisk bank/kapital ved bruk','Input')]
for r in assumptions: ws.append(r)
for r in range(3,23):
    ws[f'C{r}'].fill=PatternFill('solid', fgColor=YELLOW)
    if 'NOK' in str(ws[f'D{r}'].value): ws[f'C{r}'].number_format='#,##0'
    elif ws[f'D{r}'].value=='%': ws[f'C{r}'].number_format='0.0%'
table(ws,2,22,1,6); widths(ws, {'A':14,'B':34,'C':16,'D':14,'E':48,'F':34})

# Pakker
ws=wb.create_sheet('Pakker_prising'); title(ws,'Pakker, prisankre og kommersiell realisme','A1:H1')
ws.append(['Pakke','Kunde','Pris lav','Pris base','Pris høy','Leveranse','Når brukes','Realisme']); header(ws[2])
for row in [
('Student Plus','Student/kandidat',79,149,249,'Flere analyser, tracker, lagrede jobber','Validering / lav terskel','Lav betalingsvilje, høy churn'),
('90-dagers jobbsøkerpakke','Student/kandidat',499,599,799,'Tidsbegrenset Pro','B2C-validering','Mer realistisk enn abonnement'),
('Campus Sprint Lite','Linjeforening/karriereutvalg',25000,25000,35000,'Workshop + tilgang + enkel rapport','Første betalte pilot','God læring, svakere margin'),
('Campus Application Sprint','Fakultet/karrieresenter',50000,60000,75000,'6–8 uker + workshop + rapport','Beste tidlige B2B2C wedge','Mest realistisk cash + distribusjon'),
('University Sprint','Universitet/karrieresenter',100000,150000,250000,'Segmentert rapport, 1000 studenter','Etter proof/case','Større salgssyklus'),
('Employer Proof Sprint','Arbeidsgiver',35000,35000,50000,'Featured roller + webinar + rapport','Tidlig employer-test','Krever kandidatworkflow i demo'),
('Employer Campaign Booster','Arbeidsgiver',60000,75000,150000,'Kampanjeside, roles, analytics','Etter campus/kandidatbevis','God oppside; ikke selg screening'),
('Career Fair Copilot','Campus/arbeidsgivergruppe',50000,50000,75000,'Roller før karrieredag + rapport','Event-sesong','Konkret og tidsavgrenset'),
('Insight Report','Campus/arbeidsgiver/bransje',20000,25000,100000,'Anonymisert skill-gap analyse','Add-on etter pilot','Høy margin, krever datagrunnlag')]: ws.append(row)
table(ws,2,11,1,8); money(ws,['C','D','E'],3,11); widths(ws, {'A':28,'B':28,'C':14,'D':14,'E':14,'F':46,'G':32,'H':34})

# Unit economics
ws=wb.create_sheet('Unit_economics'); title(ws,'Unit economics per pakke','A1:J1')
ws.append(['Scenario','Inntekt','Kapasitet/reach','Timer levering','Timer salg','LLM/infra','Direkte kost','Bruttomargin','Bidragsmargin inkl salg','Kommentar']); header(ws[2])
ue=[
('Linjeforening Mini',25000,100,25,4,1000,'=D3*Forutsetninger!$C$11+F3','=1-G3/B3','=1-(G3+E3*Forutsetninger!$C$11)/B3','Nyttig for referanse, ikke hovedmodell'),
('Fakultet Pilot',60000,300,50,6,3500,'=D4*Forutsetninger!$C$11+F4','=1-G4/B4','=1-(G4+E4*Forutsetninger!$C$11)/B4','Beste tidlige balanse'),
('Universitet Sprint',150000,1000,100,10,8000,'=D5*Forutsetninger!$C$11+F5','=1-G5/B5','=1-(G5+E5*Forutsetninger!$C$11)/B5','Bra margin, krever proof'),
('Employer Proof Sprint',35000,300,30,8,1500,'=D6*Forutsetninger!$C$11+F6','=1-G6/B6','=1-(G6+E6*Forutsetninger!$C$11)/B6','Selg læring/reach, ikke hires'),
('Graduate Campaign',75000,1200,65,10,4000,'=D7*Forutsetninger!$C$11+F7','=1-G7/B7','=1-(G7+E7*Forutsetninger!$C$11)/B7','God etter dokumentert bruk'),
('Career Fair Copilot',50000,500,35,6,2500,'=D8*Forutsetninger!$C$11+F8','=1-G8/B8','=1-(G8+E8*Forutsetninger!$C$11)/B8','Event-drevet'),
('Insight Report',25000,0,18,4,0,'=D9*Forutsetninger!$C$11+F9','=1-G9/B9','=1-(G9+E9*Forutsetninger!$C$11)/B9','Høy margin når data finnes')]
for row in ue: ws.append(row)
table(ws,2,9,1,10); money(ws,['B','F','G'],3,9); pct(ws,['H','I'],3,9); widths(ws, {'A':26,'B':14,'C':16,'D':14,'E':12,'F':12,'G':14,'H':14,'I':18,'J':44})

months=['Mai-26','Jun-26','Jul-26','Aug-26','Sep-26','Okt-26','Nov-26','Des-26','Jan-27','Feb-27','Mar-27','Apr-27']
new_users=[50,80,120,180,250,350,500,650,800,950,1100,1250]
fixed_base=[30000,35000,45000,60000,75000,90000,110000,130000,150000,170000,190000,220000]
campus_base=[0,0,0,25000,0,60000,0,0,60000,0,150000,0]
employer_base=[0,0,0,0,0,0,0,35000,0,75000,0,75000]
zero=[0]*12
campus_1m=[25000,25000,50000,50000,50000,50000,50000,50000,0,100000,0,0]
employer_1m=[0,25000,0,60000,120000,150000,75000,75000,75000,0,0,0]
workshop_1m=[0,20000,50000,0,0,0,50000,50000,0,0,25000,0]
insight_1m=[0,0,0,0,0,0,0,50000,0,0,0,0]
fixed_1m=[30000,35000,45000,60000,80000,100000,120000,140000,150000,160000,170000,180000]

def make_model(name,campus,employer,workshop,insight,fixed,title_text):
    ws=wb.create_sheet(name); title(ws,title_text,'A1:N1')
    ws.append(['Linje']+months+['Sum/Slutt']); header(ws[2])
    labels=['Nye brukere','Nye betalende','Aktive mnd-ab.','B2C MRR / abonnement','90d pakke cash','Campusinntekt','Employerinntekt','Workshop/add-ons','Insight reports','Total inntekt','LLM/hosting + basisinfra','Pilot-/kampanjeleveranse','Betalings-/transaksjonskost','Direkte kost / COGS','Bruttobidrag','Bruttomargin','Fastkost / OPEX','Netto cashflow før finansiering','Kumulativ cashflow','Estimert MRR slutt']
    for i,l in enumerate(labels,start=3): ws.cell(i,1,l)
    for c,v in enumerate(new_users,start=2): ws.cell(3,c,v)
    for c in range(2,14):
        col=get_column_letter(c); prev=get_column_letter(c-1)
        ws.cell(4,c,f'={col}3*Forutsetninger!$C$3')
        ws.cell(5,c,f'={col}4*Forutsetninger!$C$6' if c==2 else f'={prev}5*(1-Forutsetninger!$C$8)+{col}4*Forutsetninger!$C$6')
        ws.cell(6,c,f'={col}5*Forutsetninger!$C$4')
        ws.cell(7,c,f'={col}4*Forutsetninger!$C$7*Forutsetninger!$C$5')
    for arr,row in [(campus,8),(employer,9),(workshop,10),(insight,11),(fixed,20)]:
        for c,v in enumerate(arr,start=2): ws.cell(row,c,v)
    for c in range(2,14):
        col=get_column_letter(c)
        ws.cell(13,c,f'=SUM({col}6:{col}12)')
        ws.cell(14,c,f'={col}3*Forutsetninger!$C$9+Forutsetninger!$C$10')
        ws.cell(15,c,f'={col}8*35%+{col}9*30%+{col}10*45%+{col}11*20%')
        ws.cell(16,c,f'=({col}6+{col}7)*2.9%')
        ws.cell(17,c,f'=SUM({col}14:{col}16)')
        ws.cell(18,c,f'={col}13-{col}17')
        ws.cell(19,c,f'=IFERROR({col}18/{col}13,0)')
        ws.cell(21,c,f'={col}18-{col}20')
        ws.cell(22,c,f'={col}21+Forutsetninger!$C$22' if c==2 else f'={prev}22+{col}21')
        ws.cell(23,c,f'={col}6')
    for r in range(3,24):
        if r in [3,4,5]: ws.cell(r,14,f'=SUM(B{r}:M{r})' if r!=5 else '=M5')
        elif r==19: ws.cell(r,14,f'=AVERAGE(B{r}:M{r})')
        elif r in [22,23]: ws.cell(r,14,f'=M{r}')
        else: ws.cell(r,14,f'=SUM(B{r}:M{r})')
    table(ws,2,23,1,14)
    for r in [13,17,18,20,21,22]:
        for c in range(1,15): ws.cell(r,c).fill=PatternFill('solid', fgColor=LIGHT_GREEN if r in [13,18] else LIGHT_GREY)
    for c in range(2,15):
        for r in list(range(6,19))+[20,21,22,23]: ws.cell(r,c).number_format='#,##0 "NOK";[Red]-#,##0 "NOK"'
        ws.cell(19,c).number_format='0.0%'
        for r in [3,4,5]: ws.cell(r,c).number_format='#,##0'
    widths(ws, {'A':34, **{get_column_letter(c):14 for c in range(2,15)}}); ws.freeze_panes='B3'
    ws['A26']='Chart: Total inntekt'; ws['A27']='Chart: Netto cashflow'; ws['A28']='Chart: Kumulativ cashflow'
    for c in range(2,14):
        col=get_column_letter(c); ws.cell(26,c,f'={col}13'); ws.cell(27,c,f'={col}21'); ws.cell(28,c,f'={col}22')
    chart=LineChart(); chart.title='Inntekt, netto og kumulativ cashflow'; chart.y_axis.title='NOK'
    chart.add_data(Reference(ws,min_col=2,max_col=13,min_row=26,max_row=28),from_rows=True,titles_from_data=True)
    chart.set_categories(Reference(ws,min_col=2,max_col=13,min_row=2)); chart.height=7; chart.width=18
    ws.add_chart(chart,'A30')

make_model('Basemodell_12m',campus_base,employer_base,zero,zero,fixed_base,'Konservativ basemodell — fra eksisterende year-1 financial model')
make_model('1M_plan_12m',campus_1m,employer_1m,workshop_1m,insight_1m,fixed_1m,'1M+ omsetningsplan — productized B2B/B2B2C roadmap')

# DCF
ws=wb.create_sheet('DCF_neddiskontering'); title(ws,'Neddiskontert cashflow / DCF','A1:N1')
ws.append(['Linje']+months+['Sum/NPV']); header(ws[2])
for i,l in enumerate(['Basemodell FCF','Basemodell diskonteringsfaktor','Basemodell nåverdi','1M-plan FCF','1M-plan diskonteringsfaktor','1M-plan nåverdi'],start=3): ws.cell(i,1,l)
for c in range(2,14):
    col=get_column_letter(c); m=c-1
    ws.cell(3,c,f'=Basemodell_12m!{col}21'); ws.cell(4,c,f'=1/(1+Forutsetninger!$C$21)^({m}/12)'); ws.cell(5,c,f'={col}3*{col}4')
    ws.cell(6,c,f"='1M_plan_12m'!{col}21"); ws.cell(7,c,f'=1/(1+Forutsetninger!$C$21)^({m}/12)'); ws.cell(8,c,f'={col}6*{col}7')
for r in [3,5,6,8]: ws.cell(r,14,f'=SUM(B{r}:M{r})')
ws['A10']='Tolkning'; ws['B10']='NPV er 12m operasjonell cashflow uten terminalverdi. Negativ NPV er normalt i tidlig MVP dersom målet er proof og fundraising.'; ws.merge_cells('B10:N10')
table(ws,2,10,1,14); money(ws,['B','C','D','E','F','G','H','I','J','K','L','M','N'],3,8); widths(ws, {'A':32, **{get_column_letter(c):14 for c in range(2,15)}})

# Scenarios
ws=wb.create_sheet('Scenarier'); title(ws,'Sensitivitet og scenarier','A1:G1')
ws.append(['Scenario','Årsinntekt','MRR mnd 12','Kapitalbehov / kum. burn','Hva må være sant','Risiko','Tiltak']); header(ws[2])
for row in [
('Downside: kandidat + 1 mini campus',112715,8224,1264951,'Lav B2B traction, svak konvertering','Kapitalbehov uten proof','Kutt fastkost; fokuser på 10 campus-samtaler'),
('Base: 4 campus + 3 employer',617632,16414,908084,'Noen betalte piloter, men treg vekst','Trenger ca. 0,9M runway','Hold burn <75–100k til 2 B2B-piloter'),
('Upside: sterk campus/employer',911279,26314,751387,'Flere kampanjer og bedre B2C','Leveransekapasitet og rapportering','Standardiser rapport og workshop'),
('Lean base',617632,16414,516584,'Samme salg, lavere fastkost','Founder time/kapasitet','Bruk productized service, ikke ansett tidlig'),
('1M+ plan',"='1M_plan_12m'!N13", "='1M_plan_12m'!N23", "=-MIN('1M_plan_12m'!B22:M22)",'21+ leveranser, 150–250 leads, 40–60 møter','Salg/distribusjon, ikke margin','Ukentlig salgsrytme + CRM + demoer')]: ws.append(row)
table(ws,2,7,1,7); money(ws,['B','C','D'],3,7); widths(ws, {'A':34,'B':16,'C':14,'D':22,'E':44,'F':34,'G':42})

# Pipeline
ws=wb.create_sheet('Pipeline'); title(ws,'Pipelinekrav for 1M NOK','A1:H1')
ws.append(['Mål/antakelse','Verdi','Formel/kommentar','','Måned','Nye leads','Outbound','Møter/demoer']); header(ws[2])
for row in [('Omsetningsmål år 1',1000000,'Fra roadmap'),('Snitt deal size',50000,'20 deals à 50k eller 14 à 75k'),('Nødvendige deals','=B3/B4','Omsetningsmål / deal size'),('Close rate kvalifiserte muligheter',0.22,'20–25 %'),('Kvalifiserte muligheter nødvendig','=B5/B6','Deals / close rate'),('Kalde/varme leads nødvendig',200,'150–250 anbefalt'),('Møter nødvendig',50,'40–60 anbefalt')]: ws.append(row)
for idx,row in enumerate([('Mai-26',50,20,8),('Jun-26',50,20,8),('Jul-26',50,20,8),('Aug-26',50,20,8),('Sep-26',50,20,8),('Okt-26',30,15,6),('Nov-26',20,10,5),('Des-26',10,5,3)],start=3):
    for j,v in enumerate(row,start=5): ws.cell(idx,j,v)
table(ws,2,10,1,8); money(ws,['B'],3,4); ws['B6'].number_format='0%'; widths(ws, {'A':34,'B':16,'C':36,'D':4,'E':14,'F':14,'G':14,'H':14})

# KPI
ws=wb.create_sheet('KPI_og_styring'); title(ws,'KPIer og beslutningsregler','A1:F1')
ws.append(['Område','KPI','Mål/terskel','Hvorfor viktig','Datakilde','Beslutningsregel']); header(ws[2])
for row in [
('Kandidat','Aktiveringsrate: CV + minst én rolle åpnet','>40 % av aktive','Viser at workflowen brukes','App eventlogg','Hvis lav: forbedre onboarding og jobbrelevans'),
('Kandidat','Prepared apply intent','Rolle åpnet + AI-handling + ATS-klikk','Kommersiell bevis','Eventlogg','Bruk som hovedmetric i rapporter'),
('B2C','Gratis→betalt','3–5 %+','Validerer betalingsvilje','Payment/CTA','Hvis lav: behold gratis og selg campus'),
('Campus','Demoer per 10 outreach','3+','Validerer kjøperinteresse','CRM','Hvis 3+ demoer: øk campusfokus'),
('Campus','Betalt pilot / LOI','1 av første 10 relevante','Tidlig proof','CRM/kontrakt','Hvis ja: prioriter Application Sprint'),
('Employer','Proof Sprint LOI/betalt','1 av 5 demoer','Validerer arbeidsgiversporet','CRM/kontrakt','Ikke bygg employer dashboard før dette'),
('Økonomi','Fast burn','<75–100k/mnd før 2 B2B-piloter','Runwaykontroll','Regnskap/budsjett','Kutt/utsett kost hvis ikke proof'),
('Personvern','Samtykke/opt-in for deling','100 % eksplisitt','Unngår screening/personvernrisiko','Produkt/juridisk','Del aldri CV-data uten opt-in')]: ws.append(row)
table(ws,2,10,1,6); widths(ws, {'A':14,'B':34,'C':24,'D':38,'E':24,'F':44})

# Risks
ws=wb.create_sheet('Risiko_budgettering'); title(ws,'Relevant startup-budsjettering: risiko, reserver og kontroller','A1:F1')
ws.append(['Kategori','Risiko','Budsjettert buffer/kontroll','Tidlig indikator','Mottiltak','Kommentar']); header(ws[2])
for row in [
('Salg','Få møter / treg B2B-syklus','Pipeline-buffer: 150–250 leads','<3 demoer per 10 outreach','Skift ICP, bruk varme introer, kortere pilot','Største risiko'),
('Leveranse','Manuell rapportering blir tidstyv','Standardiser rapportmal og eventlogg','Timer/pilot > plan','Bygg eksport CSV/JSON før dashboard','Påvirker margin'),
('Produkt','Demo ikke stabil nok','Dediker sprint til demo-stabilitet','Feil i live-demo','Fast demo-dataset, smoke tests','Viktig før salg'),
('Kost','Fast burn løper foran proof','Maks 75–100k før 2 B2B-piloter','Kum. burn > plan','Utsett ansettelser, founder-led sales','Runwaykontroll'),
('Compliance','AI-screening/persondata','Juridisk/personvernbuffer før employer-data','Kunder spør om CV-database','Selg anonymisert rapport + opt-in','Ikke selg shortlist tidlig'),
('Sesong','Internship/graduate er sesongbasert','90-dagers pakker + campusårsavtale','Lav aktivitet utenom sesong','Eventpakker, renewals, rapporter','Planlegg Q4/Q1'),
('B2C','Lav betalingsvilje','Ikke baser runway på B2C','Konvertering <3 %','Hold kandidatprodukt freemium','B2C som validering')]: ws.append(row)
table(ws,2,9,1,6); widths(ws, {'A':16,'B':32,'C':34,'D':28,'E':42,'F':34})

# Dashboard
ws=wb.create_sheet('Dashboard',1); title(ws,'Dashboard — nøkkeltall','A1:H1')
ws.append(['Nøkkeltall','Verdi','Kommentar']); header(ws[2])
for row in [('Basemodell total inntekt','=Basemodell_12m!N13','Konservativ 12m'),('Basemodell kapitalbehov','=-MIN(Basemodell_12m!B22:M22)','Negativ kum. cashflow'),('Basemodell NPV','=DCF_neddiskontering!N5','12m uten terminalverdi'),('1M-plan total inntekt',"='1M_plan_12m'!N13",'Målplan fra revenue roadmap'),('1M-plan kapitalbehov',"=-MIN('1M_plan_12m'!B22:M22)",'Negativ kum. cashflow'),('1M-plan NPV','=DCF_neddiskontering!N8','12m uten terminalverdi'),('Beste første wedge','Campus Application Sprint','Cash + distribusjon'),('Viktigste kostregel','Ikke >75–100k burn før 2 B2B-piloter','Fra beslutningsregler')]: ws.append(row)
table(ws,2,10,1,3); money(ws,['B'],3,8); widths(ws, {'A':34,'B':24,'C':56})
chart=BarChart(); chart.title='1M-plan: total inntekt per måned'; chart.y_axis.title='NOK'
chart.add_data(Reference(wb['1M_plan_12m'],min_col=2,max_col=13,min_row=13,max_row=13),from_rows=True,titles_from_data=False)
chart.set_categories(Reference(wb['1M_plan_12m'],min_col=2,max_col=13,min_row=2)); chart.height=7; chart.width=18
ws.add_chart(chart,'E3')

for ws in wb.worksheets:
    ws.sheet_view.showGridLines=False
    if ws.title not in ['README','Dashboard']: ws.freeze_panes='B3'
    for row in ws.iter_rows():
        for cell in row:
            cell.alignment=Alignment(vertical='top', wrap_text=True)

wb.save(OUT_PATH)
wb2=load_workbook(OUT_PATH, data_only=False)
print(json.dumps({'path':OUT_PATH,'sheets':wb2.sheetnames,'sheet_count':len(wb2.sheetnames),'size_bytes':os.path.getsize(OUT_PATH)}, ensure_ascii=False, indent=2))
