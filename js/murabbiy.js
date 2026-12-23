/* «Murabbiy» (23.12.2026, Multi-Level, ML - SITE & SERVER): the student's own coach.
   1. Mistakes come back after 1, 3, 7 and 14 days (wrong again = back to 1 day). Built from the student's own checked answers on the
      server (action coach = Xatolarim's list) and every review done on takror.html (edu.ml_review), so it is the same on any phone.
      A right answer is a step only on or after its day: a retry the same day does not move it. Never changes results or km.
   2. «Bugungi reja» on the home, in the place of the red next-step card: up to 3 tasks (the mistakes due today, the weakest question
      type, the next map step), each with «Nega shu?». Only maps the student really has. With too little data the old card stays.
   3. Weak spots by question type in Tahlil, with the plan's labels (docs/EDUNEST-2.0-PLAN.md).
   One file for two pages: index.html (after js/app.js) and takror.html (= mashq.html as built, with this file BEFORE the unchanged
   js/mashq.js: Xatolarim's own practice, given only the questions due today). No file: nothing changes. */
(function(){
const DAY=864e5,IV=[1,3,7,14],CAP=10,WIN=60;
let TAGS={"types":{"L1_reply":["L",1,"Qisqa dialog: mos javobni tanlash"],"L2_gap":["L",2,"Eslatmani to‘ldirish (1 so‘z / raqam)"],"L3_match":["L",3,"So‘zlovchilarni moslash"],"L4_map":["L",4,"Xaritada joyni belgilash"],"L5_mcq":["L",5,"Parchalar: to‘g‘ri javobni tanlash"],"L6_gap":["L",6,"Ma’ruza: bo‘sh joyni to‘ldirish"],"R1_gap":["R",1,"Matndagi bo‘sh joy (1 so‘z)"],"R2_match":["R",2,"Matnlar va gaplarni moslash"],"R3_head":["R",3,"Xatboshiga sarlavha tanlash"],"R4_mcq":["R",4,"Uzun matn: to‘g‘ri javobni tanlash"],"R4_tfni":["R",4,"True / False / No Information"],"R5_gap":["R",5,"Xulosani to‘ldirish (1 so‘z / raqam)"],"R5_mcq":["R",5,"Uzun matn: to‘g‘ri javobni tanlash"],"G_gap":["G",null,"Grammatika: fe’lni to‘g‘ri shaklda yozish"],"G_mcq":["G",null,"Grammatika: to‘g‘ri variantni tanlash"],"G_order":["G",null,"Grammatika: so‘zlardan gap tuzish"],"V_gap":["V",null,"Lug‘at: matndagi bo‘sh joy"],"V_verb3":["V",null,"Noto‘g‘ri fe’llar: 3 shakl"]},"topics":["Ta’lim va o‘qish","Ish va kasb","Sayohat va dam olish","Salomatlik","Ovqat","Tabiat, hayvonlar, ekologiya","Fan va texnologiya","San’at, madaniyat, ommaviy axborot","Sport","Tarix","Psixologiya","Tillar","Transport","Jamiyat, shahar, odamlar","Pul, savdo, biznes"],"t":{"lm01":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:7,15-18:L3_match:-1,19-23:L4_map:-1,24-25:L5_mcq:2,26-27:L5_mcq:6,28-29:L5_mcq:7,30-35:L6_gap:5"},"lm02":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:7,15-18:L3_match:-1,19-23:L4_map:-1,24-25:L5_mcq:-1,26-27:L5_mcq:13,28-29:L5_mcq:6,30-35:L6_gap:2"},"lm03":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:14,15-18:L3_match:-1,19-23:L4_map:-1,24-25:L5_mcq:8,26-27:L5_mcq:13,28-29:L5_mcq:7,30-35:L6_gap:2"},"lm04":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:2,15-18:L3_match:-1,19-23:L4_map:-1,24-27:L5_mcq:7,28-29:L5_mcq:5,30-35:L6_gap:8"},"lm05":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:11,15-18:L3_match:1,19-23:L4_map:-1,24-25:L5_mcq:8,26-27:L5_mcq:5,28-29:L5_mcq:7,30-35:L6_gap:4"},"lm06":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:0,15-18:L3_match:1,19-23:L4_map:-1,24-25:L5_mcq:1,26-27:L5_mcq:9,28-29:L5_mcq:2,30-35:L6_gap:9"},"lm07":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:0,15-18:L3_match:1,19-23:L4_map:-1,24-25:L5_mcq:2,26-29:L5_mcq:7,30-35:L6_gap:9"},"lm08":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:5,15-18:L3_match:7,19-23:L4_map:-1,24-25:L5_mcq:1,26-27:L5_mcq:5,28-29:L5_mcq:14,30-35:L6_gap:5"},"lm09":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:7,15-18:L3_match:-1,19-23:L4_map:-1,24-25:L5_mcq:0,26-27:L5_mcq:1,28-29:L5_mcq:0,30-35:L6_gap:1"},"lm10":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:7,15-18:L3_match:13,19-23:L4_map:-1,24-25:L5_mcq:-1,26-27:L5_mcq:13,28-29:L5_mcq:7,30-35:L6_gap:7"},"ml1":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:7,15-18:L3_match:-1,19-23:L4_map:-1,24-29:L5_mcq:7,30-35:L6_gap:11"},"nm1":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:0,15-18:L3_match:1,19-23:L4_map:-1,24-25:L5_mcq:14,26-27:L5_mcq:8,28-29:L5_mcq:7,30-35:L6_gap:8"},"nm2":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:12,15-18:L3_match:1,19-23:L4_map:-1,24-27:L5_mcq:0,28-29:L5_mcq:12,30-35:L6_gap:12"},"nm3":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:4,15-18:L3_match:-1,19-23:L4_map:-1,24-27:L5_mcq:1,28-29:L5_mcq:0,30-35:L6_gap:1"},"nm4":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:2,15-18:L3_match:3,19-23:L4_map:-1,24-25:L5_mcq:1,26-27:L5_mcq:0,28-29:L5_mcq:1,30-35:L6_gap:8"},"lc11":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:12,15-18:L3_match:5,19-23:L4_map:-1,24-25:L5_mcq:7,26-27:L5_mcq:14,28-29:L5_mcq:2,30-35:L6_gap:12"},"lc12":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:9,15-18:L3_match:13,19-23:L4_map:-1,24-25:L5_mcq:0,26-27:L5_mcq:12,28-29:L5_mcq:7,30-35:L6_gap:6"},"lc19":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:4,15-18:L3_match:1,19-23:L4_map:-1,24-25:L5_mcq:7,26-27:L5_mcq:8,28-29:L5_mcq:1,30-35:L6_gap:7"},"lc25":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:7,15-18:L3_match:1,19-23:L4_map:-1,24-25:L5_mcq:7,26-29:L5_mcq:0,30-35:L6_gap:2"},"lc29":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:1,15-18:L3_match:-1,19-23:L4_map:-1,24-29:L5_mcq:0,30-35:L6_gap:1"},"lmp8":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:2,15-18:L3_match:-1,19-23:L4_map:-1,24-29:L5_mcq:-1,30-35:L6_gap:8"},"rc09":{"exam":"1-6:R1_gap:5,7-14:R2_match:2,15-20:R3_head:4,21-24:R4_mcq:9,25-29:R4_tfni:9,30-33:R5_gap:5,34-35:R5_mcq:5"},"rc11":{"exam":"1-6:R1_gap:3,7-14:R2_match:7,15-20:R3_head:2,21-24:R4_mcq:9,25-29:R4_tfni:9,30-33:R5_gap:7,34-35:R5_mcq:7"},"rc12":{"exam":"1-6:R1_gap:10,7-14:R2_match:2,15-20:R3_head:13,21-24:R4_mcq:14,25-29:R4_tfni:14,30-33:R5_gap:3,34-35:R5_mcq:3"},"rc19":{"exam":"1-6:R1_gap:13,7-14:R2_match:0,15-20:R3_head:5,21-24:R4_mcq:6,25-29:R4_tfni:6,30-33:R5_gap:5,34-35:R5_mcq:5"},"rc25":{"exam":"1-6:R1_gap:6,7-14:R2_match:2,15-20:R3_head:13,21-24:R4_mcq:5,25-29:R4_tfni:5,30-33:R5_gap:9,34-35:R5_mcq:9"},"rc29":{"exam":"1-6:R1_gap:14,7-14:R2_match:7,15-20:R3_head:2,21-24:R4_mcq:6,25-29:R4_tfni:6,30-33:R5_gap:7,34-35:R5_mcq:7"},"ml11":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:7,15-18:L3_match:7,19-23:L4_map:-1,24-25:L5_mcq:7,26-27:L5_mcq:8,28-29:L5_mcq:0,30-35:L6_gap:9"},"rm17":{"exam":"1-6:R1_gap:7,7-14:R2_match:4,15-20:R3_head:14,21-24:R4_mcq:10,25-29:R4_tfni:10,30-33:R5_gap:10,34-35:R5_mcq:10"},"rp3p2":{"e1":"15-20:R3_head:5","e2":"15-20:R3_head:12","e3":"15-20:R3_head:3","e4":"15-20:R3_head:5","e5":"15-20:R3_head:-1"},"rp4p1":{"e1":"21-24:R4_mcq:5,25-29:R4_tfni:5"},"rp5p1":{"e1":"30-33:R5_gap:3,34-35:R5_mcq:3","e2":"30-33:R5_gap:12,34-35:R5_mcq:12","e3":"30-33:R5_gap:12,34-35:R5_mcq:12","e4":"30-33:R5_gap:5,34-35:R5_mcq:5","e5":"30-33:R5_gap:10,34-35:R5_mcq:10"},"ml2":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:1,15-18:L3_match:-1,19-23:L4_map:-1,24-29:L5_mcq:1,30-35:L6_gap:5"},"rm5":{"exam":"1-6:R1_gap:6,7-14:R2_match:14,15-20:R3_head:5,21-24:R4_mcq:-1,25-29:R4_tfni:-1,30-33:R5_gap:6,34-35:R5_mcq:6"},"lf19":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:2,15-18:L3_match:-1,19-23:L4_map:-1,24-25:L5_mcq:0,26-27:L5_mcq:3,28-29:L5_mcq:-1,30-35:L6_gap:9"},"ml13":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:5,15-18:L3_match:7,19-23:L4_map:-1,24-25:L5_mcq:8,26-27:L5_mcq:7,28-29:L5_mcq:5,30-35:L6_gap:1"},"ml4":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:2,15-18:L3_match:-1,19-23:L4_map:-1,24-25:L5_mcq:7,26-27:L5_mcq:-1,28-29:L5_mcq:1,30-35:L6_gap:5"},"ml8":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:7,15-18:L3_match:5,19-23:L4_map:-1,24-29:L5_mcq:1,30-35:L6_gap:13"},"rm14":{"exam":"1-6:R1_gap:7,7-14:R2_match:1,15-20:R3_head:11,21-24:R4_mcq:9,25-29:R4_tfni:9,30-33:R5_gap:10,34-35:R5_mcq:10"},"rm15":{"exam":"1-6:R1_gap:13,7-14:R2_match:-1,15-20:R3_head:5,21-24:R4_mcq:3,25-29:R4_tfni:3,30-33:R5_gap:10,34-35:R5_mcq:10"},"rt6":{"exam":"1-6:R1_gap:2,7-14:R2_match:8,15-20:R3_head:-1,21-24:R4_mcq:8,25-29:R4_tfni:8,30-33:R5_gap:5,34-35:R5_mcq:5"},"ml9":{"exam":"1-8:L1_reply:-1,9-14:L2_gap:4,15-18:L3_match:0,19-23:L4_map:-1,24-27:L5_mcq:7,28-29:L5_mcq:8,30-35:L6_gap:9"},"rp3p1":{"e1":"15-17:R3_head:6","e2":"15-17:R3_head:5","e3":"15-17:R3_head:4","e4":"15-17:R3_head:13","e5":"15-17:R3_head:4","e6":"15-17:R3_head:2","e7":"15-17:R3_head:5","e8":"15-17:R3_head:3","e9":"15-17:R3_head:9","e10":"15-17:R3_head:6","e11":"15-17:R3_head:5","e12":"15-17:R3_head:13","e13":"15-17:R3_head:5","e14":"15-17:R3_head:12","e15":"15-17:R3_head:10","e16":"15-17:R3_head:5","e17":"15-17:R3_head:14","e18":"15-17:R3_head:3","e19":"15-17:R3_head:6","e20":"15-17:R3_head:7","e21":"15-17:R3_head:10","e22":"15-17:R3_head:5","e23":"15-17:R3_head:10","e24":"15-17:R3_head:1","e25":"15-17:R3_head:11","e26":"15-17:R3_head:2","e27":"15-17:R3_head:3","e28":"15-17:R3_head:10"},"rt12":{"exam":"1-6:R1_gap:2,7-14:R2_match:12,15-20:R3_head:7,21-24:R4_mcq:4,25-29:R4_tfni:4,30-33:R5_gap:13,34-35:R5_mcq:13"},"rm1":{"exam":"1-6:R1_gap:5,7-14:R2_match:2,15-20:R3_head:0,21-24:R4_mcq:4,25-29:R4_tfni:4,30-33:R5_gap:6,34-35:R5_mcq:6"},"rp3":{"e1":"15-20:R3_head:14","e2":"15-20:R3_head:5","e3":"15-20:R3_head:14","e4":"15-20:R3_head:14","e5":"15-20:R3_head:14","e6":"15-20:R3_head:14","e7":"15-20:R3_head:14","e8":"15-20:R3_head:14","e9":"15-20:R3_head:14","e10":"15-20:R3_head:5","e11":"15-20:R3_head:2","e12":"15-20:R3_head:0"},"rp2b1":{"e1":"1-5:R2_match:14","e2":"1-5:R2_match:7","e3":"1-5:R2_match:7","e4":"1-5:R2_match:7","e5":"1-5:R2_match:0","e6":"1-5:R2_match:2","e7":"1-5:R2_match:9"},"voc1":{"ftx":"1-20:V_gap:-1","wsx":"1-20:V_gap:1"},"lp2":{"e1":"9-14:L2_gap:9","e2":"9-14:L2_gap:0","e3":"9-14:L2_gap:7","e4":"9-14:L2_gap:7","e5":"9-14:L2_gap:4","e6":"9-14:L2_gap:8","e7":"9-14:L2_gap:7","e8":"9-14:L2_gap:7","e9":"9-14:L2_gap:-1"},"lp4":{"e1":"19-23:L4_map:-1","e2":"19-23:L4_map:-1","e3":"19-23:L4_map:-1","e4":"19-23:L4_map:-1","e5":"19-23:L4_map:-1","e6":"19-23:L4_map:-1","e7":"19-23:L4_map:-1","e8":"19-23:L4_map:-1"},"lp5":{"e1":"24-25:L5_mcq:5,26-27:L5_mcq:1,28-29:L5_mcq:-1","e2":"24-29:L5_mcq:7","e3a":"24-25:L5_mcq:7","e3b":"26-27:L5_mcq:12","e3c":"28-29:L5_mcq:7","e4":"24-25:L5_mcq:13,26-27:L5_mcq:1,28-29:L5_mcq:4","e5":"24-25:L5_mcq:13,26-29:L5_mcq:7","e6":"24-25:L5_mcq:7,26-27:L5_mcq:13,28-29:L5_mcq:14","e7":"24-25:L5_mcq:9,26-27:L5_mcq:4,28-29:L5_mcq:7","e8":"24-25:L5_mcq:0,26-27:L5_mcq:14,28-29:L5_mcq:6","e9":"1-2:L5_mcq:11,3-4:L5_mcq:2,5-6:L5_mcq:5"},"lp6":{"e1":"30-35:L6_gap:5","e2":"30-35:L6_gap:6","e3":"30-35:L6_gap:14","e4":"30-35:L6_gap:5","e5":"30-35:L6_gap:5","e6":"30-35:L6_gap:3","e7":"30-35:L6_gap:7","e8":"30-35:L6_gap:10","e9":"30-35:L6_gap:5","e10":"30-35:L6_gap:4","e11":"30-35:L6_gap:6"},"gr1":{"m1":"1-10:G_gap:-1","m2":"1-8:G_gap:-1","m3":"1-8:G_gap:-1","m4":"1-8:G_mcq:-1","m5":"1-6:G_mcq:-1"},"gr2":{"m1":"1-10:G_gap:-1","m2":"1-8:G_gap:-1","m3":"1-8:G_mcq:-1","m4":"1-9:G_mcq:-1","m5":"1-6:G_order:-1"},"gr3":{"m1":"1-10:G_gap:-1","m2":"1-8:G_mcq:-1","m3":"1-7:G_mcq:-1","m4":"1-5:G_order:-1"},"gr4":{"m1":"1-10:G_gap:-1","m2":"1-10:G_mcq:-1","m3":"1-8:G_mcq:-1","m4":"1-6:G_order:-1"},"gr5":{"m1":"1-10:G_gap:-1","m2":"1-8:G_gap:-1","m3":"1-8:G_gap:-1","m4":"1-6:G_gap:-1","m5":"1-8:G_mcq:-1","m6":"1-5:G_order:-1"},"iv1x":{"m1":"1-25:V_verb3:-1","m2":"1-25:V_verb3:-1","m3":"1-25:V_verb3:-1","m4":"1-25:V_verb3:-1","m5":"1-25:V_verb3:-1","m6":"1-25:V_verb3:-1","m7":"1-25:V_verb3:-1","m8":"1-25:V_verb3:-1"},"lb1":{"t15":"1-8:L1_reply:-1","t17":"1-8:L1_reply:-1","t22":"1-8:L1_reply:-1","t23":"1-8:L1_reply:-1","t11":"1-8:L1_reply:-1","t12":"1-8:L1_reply:-1","t19":"1-8:L1_reply:-1","t25":"1-8:L1_reply:-1","t29":"1-8:L1_reply:-1"},"lb2":{"t15":"9-14:L2_gap:7","t17":"9-14:L2_gap:9","t22":"9-14:L2_gap:2","t23":"9-14:L2_gap:2","t11":"9-14:L2_gap:12","t12":"9-14:L2_gap:9","t19":"9-14:L2_gap:4","t25":"9-14:L2_gap:7","t29":"9-14:L2_gap:1"},"lb3":{"t15":"15-18:L3_match:1","t17":"15-18:L3_match:2","t22":"15-18:L3_match:1","t23":"15-18:L3_match:7","t11":"15-18:L3_match:5","t12":"15-18:L3_match:13","t19":"15-18:L3_match:1","t25":"15-18:L3_match:1","t29":"15-18:L3_match:-1"},"lb4":{"t15":"19-23:L4_map:-1","t17":"19-23:L4_map:-1","t22":"19-23:L4_map:-1","t23":"19-23:L4_map:-1","t11":"19-23:L4_map:-1","t12":"19-23:L4_map:-1","t19":"19-23:L4_map:-1","t25":"19-23:L4_map:-1","t29":"19-23:L4_map:-1"},"lb5":{"t15":"24-25:L5_mcq:6,26-27:L5_mcq:4,28-29:L5_mcq:10","t17":"24-25:L5_mcq:7,26-27:L5_mcq:8,28-29:L5_mcq:7","t22":"24-25:L5_mcq:6,26-27:L5_mcq:4,28-29:L5_mcq:2","t23":"24-25:L5_mcq:13,26-27:L5_mcq:8,28-29:L5_mcq:7","t11":"24-25:L5_mcq:7,26-27:L5_mcq:14,28-29:L5_mcq:2","t12":"24-25:L5_mcq:0,26-27:L5_mcq:12,28-29:L5_mcq:7","t19":"24-25:L5_mcq:7,26-27:L5_mcq:8,28-29:L5_mcq:1","t25":"24-25:L5_mcq:7,26-29:L5_mcq:0","t29":"24-29:L5_mcq:0"},"lb6":{"t15":"30-35:L6_gap:5","t17":"30-35:L6_gap:8","t22":"30-35:L6_gap:5","t23":"30-35:L6_gap:1","t11":"30-35:L6_gap:12","t12":"30-35:L6_gap:6","t19":"30-35:L6_gap:7","t25":"30-35:L6_gap:2","t29":"30-35:L6_gap:1"},"rb2":{"t15":"7-14:R2_match:7","t17":"7-14:R2_match:4","t22":"7-14:R2_match:-1","t23":"7-14:R2_match:0","t11":"7-14:R2_match:7","t12":"7-14:R2_match:2","t19":"7-14:R2_match:0","t20":"7-14:R2_match:9","t25":"7-14:R2_match:2","t29":"7-14:R2_match:7"},"rb3":{"t15":"15-20:R3_head:10","t17":"15-20:R3_head:5","t22":"15-20:R3_head:5","t23":"15-20:R3_head:4","t11":"15-20:R3_head:2","t12":"15-20:R3_head:13","t19":"15-20:R3_head:5","t20":"15-20:R3_head:11","t25":"15-20:R3_head:13","t29":"15-20:R3_head:2"},"rb4":{"t15":"21-24:R4_mcq:11,25-29:R4_tfni:11","t17":"21-24:R4_mcq:12,25-29:R4_tfni:12","t22":"21-24:R4_mcq:7,25-29:R4_tfni:7","t23":"21-24:R4_mcq:5,25-29:R4_tfni:5","t11":"21-24:R4_mcq:9,25-29:R4_tfni:9","t12":"21-24:R4_mcq:14,25-29:R4_tfni:14","t19":"21-24:R4_mcq:6,25-29:R4_tfni:6","t20":"21-24:R4_mcq:5,25-29:R4_tfni:5","t25":"21-24:R4_mcq:5,25-29:R4_tfni:5","t29":"21-24:R4_mcq:6,25-29:R4_tfni:6"},"rb5":{"t15":"30-33:R5_gap:5,34-35:R5_mcq:5","t17":"30-33:R5_gap:5,34-35:R5_mcq:5","t22":"30-33:R5_gap:3,34-35:R5_mcq:3","t23":"30-33:R5_gap:9,34-35:R5_mcq:9","t11":"30-33:R5_gap:7,34-35:R5_mcq:7","t12":"30-33:R5_gap:3,34-35:R5_mcq:3","t19":"30-33:R5_gap:5,34-35:R5_mcq:5","t20":"30-33:R5_gap:6,34-35:R5_mcq:6","t25":"30-33:R5_gap:9,34-35:R5_mcq:9","t29":"30-33:R5_gap:7,34-35:R5_mcq:7"},"booster":{"1":"1-6:R1_gap:5","2":"1-6:R1_gap:4","3":"1-6:R1_gap:5","4":"1-6:R1_gap:1","5":"1-6:R1_gap:5","6":"1-6:R1_gap:5","7":"1-6:R1_gap:13","8":"1-6:R1_gap:12","9":"1-6:R1_gap:12","10":"1-6:R1_gap:5","11":"1-6:R1_gap:0","12":"1-6:R1_gap:13","13":"1-6:R1_gap:5","14":"1-6:R1_gap:4","15":"1-6:R1_gap:3","16":"1-6:R1_gap:3","17":"1-6:R1_gap:3","18":"1-6:R1_gap:1","19":"1-6:R1_gap:5","20":"1-6:R1_gap:6","21":"1-6:R1_gap:9","22":"1-6:R1_gap:3","23":"1-6:R1_gap:5","24":"1-6:R1_gap:5","25":"1-6:R1_gap:5","26":"1-6:R1_gap:9","27":"1-6:R1_gap:3","28":"1-6:R1_gap:4","29":"1-6:R1_gap:5","30":"1-6:R1_gap:9"},"rm12":{"exam":"1-6:R1_gap:4,7-14:R2_match:-1,15-20:R3_head:5,21-24:R4_mcq:5,25-29:R4_tfni:5,30-33:R5_gap:5,34-35:R5_mcq:5"},"rn1":{"exam":"1-6:R1_gap:13,7-14:R2_match:-1,15-20:R3_head:3,21-24:R4_mcq:13,25-29:R4_tfni:13,30-33:R5_gap:6,34-35:R5_mcq:6"},"rn2":{"exam":"1-6:R1_gap:2,7-14:R2_match:-1,15-20:R3_head:13,21-24:R4_mcq:5,25-29:R4_tfni:5,30-33:R5_gap:13,34-35:R5_mcq:13"},"rn3":{"exam":"1-6:R1_gap:13,7-14:R2_match:7,15-20:R3_head:2,21-24:R4_mcq:5,25-29:R4_tfni:5,30-33:R5_gap:5,34-35:R5_mcq:5"},"rn4":{"exam":"1-6:R1_gap:5,7-14:R2_match:-1,15-20:R3_head:6,21-24:R4_mcq:6,25-29:R4_tfni:6,30-33:R5_gap:9,34-35:R5_mcq:9"}}};
const day0=t=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()};
const addD=(t,n)=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n).getTime()};
const nrm=s=>String(s==null?'':s).trim().toLowerCase();
const PRE={lb:'L',lp:'L',lm:'L',ml:'L',nm:'L',lf:'L',lc:'L',bi:'L',rm:'R',rn:'R',rt:'R',rp:'R',rc:'R',rb:'R',gr:'G',iv:'G',vo:'V',ad:'V'};
function skill(r){if(r.k==='bx')return 'R';if(r.k==='gr')return 'G';const t=r.ti||'';   /* as Xatolarim's xSkill */
  if(/^\s*listening/i.test(t))return 'L';if(/^\s*reading/i.test(t))return 'R';if(/^\s*gramm/i.test(t))return 'G';if(/^\s*(lug|vocab)/i.test(t))return 'V';
  return PRE[String(r.d||'').slice(0,2)]||'O'}
const real=r=>r&&r.d&&!/^g3/.test(r.d)&&Array.isArray(r.det)&&r.det.length&&!(r.k==='exam'&&/^[WS]$/.test(r.x));
const half=r=>r.det.filter(x=>Array.isArray(x)&&nrm(x[1])).length*2>=r.det.length;
/* one question's answers [time, right], oldest first: wrong = back to step 1 (tomorrow), right on or after its day = the next step */
function climb(e,E,now){E.sort((a,b)=>a[0]-b[0]).forEach(([t,ok])=>{if(t>now+6e4)return;
  if(!ok){e.wrong++;e.step=1;e.due=addD(t,1)}
  else if(e.step&&t>=e.due){if(e.step>=4)e.step=e.due=0;else{e.step++;e.due=addD(t,IV[e.step-1])}}});return e}
/* every question ever answered wrong and its place on the ladder: step 1-4 (0 = learnt), due = the day it comes back.
   rev: the reviews, [question key, time, right 1/0] */
function sched(rows,rev,now){const ev={};
  (rows||[]).filter(real).forEach(r=>{const h=half(r);
    r.det.forEach(x=>{if(!Array.isArray(x))return;const ok=!!+x[2];if(!ok&&!nrm(x[1])&&!h)return;
      const key=r.k+'|'+r.d+'|'+r.x+'|'+x[0];
      (ev[key]=ev[key]||{key,k:r.k,d:String(r.d),x:String(r.x),n:String(x[0]),ti:r.ti||'',sk:skill(r),E:[]}).E.push([+r.at,ok])})});
  (rev||[]).forEach(v=>{const e=v&&ev[v[0]];if(e&&+v[1])e.E.push([+v[1],!!+v[2]])});
  const out=[];
  Object.values(ev).forEach(e=>{e.step=e.due=e.wrong=0;climb(e,e.E,now);delete e.E;if(e.wrong)out.push(e)});
  return out}
/* the home keeps only the result of sched (from the time `since`): the reviews made after it move the same ladder */
function move(L,rev,since,now){const by={};(rev||[]).forEach(v=>{if(v&&+v[1]>since)(by[v[0]]=by[v[0]]||[]).push([+v[1],!!+v[2]])});
  return L.map(e=>by[e.key]?climb({...e},by[e.key],now):e)}
const dueNow=(L,now)=>L.filter(e=>e.step&&e.due<=day0(now));
/* tags (ML - MATERIALS, no answers): [type, topic] of a question, or null; topic -1 = none */
function tag(d,x,n){const D=TAGS&&TAGS.t[d],r=D&&(D[x]||(/^p\d$/.test(x)&&D.exam));if(!r)return null;n=+n;
  for(const a of r.split(',')){const p=a.split(':'),q=p[0].split('-');if(n>=+q[0]&&n<=+q[1])return [p[1],+p[2]]}return null}
/* can the player ask it on its own? Not the Boosters of lb.html, Basic IELTS Listening, and grammar's ordering / tapping / matching */
function can(e){if(e.k!=='bx'&&/^([lr]b\d|bil)/.test(e.d))return false;const t=tag(e.d,e.x,e.n);return !(t&&/^G_(order|tap|match)$/.test(t[0]))}
const seen=(rev,now)=>new Set((rev||[]).filter(v=>v&&+v[1]>=day0(now)).map(v=>v[0]));   /* reviewed today */
function pool(L,rev,now,skip){const S=seen(rev,now);return dueNow(L,now).filter(e=>can(e)&&!S.has(e.key)&&!(skip||{})[e.key]).sort((a,b)=>(b.wrong-a.wrong)||(a.due-b.due)||(a.key<b.key?-1:1))}
const today=(L,rev,now,skip)=>pool(L,rev,now,skip).slice(0,Math.max(0,CAP-seen(rev,now).size));
/* right answers by question type. lab: weak = "Zaif joy", the page's own rule (2+ mocks, all of them together under 60%); maybe =
   "Ehtimoliy zaif joy" (2+ results of the last 60 days under 60%); few = "Ma'lumot yetarli emas"; good = no label.
   show = [right, of, results, 1 mocks / 0 all results of the 60 days]: the numbers the label comes from.
   m / pm: % in the last 30 days and the 30 before, only with 20+ answers in each */
function types(rows,now){const S={};
  (rows||[]).filter(real).forEach(r=>{const at=+r.at;if(at>now+6e4||!half(r)||/xatolar ustida/.test(r.ti||''))return;const R={},in60=at>=now-WIN*DAY,mk=r.k==='exam';
    if(!in60&&!mk)return;
    r.det.forEach(x=>{if(!Array.isArray(x))return;const t=tag(r.d,r.x,x[0]);if(!t)return;const o=R[t[0]]||(R[t[0]]={ok:0,of:0});o.of++;if(+x[2])o.ok++});
    Object.keys(R).forEach(t=>{const o=R[t],s=S[t]||(S[t]={t,ok:0,of:0,n:0,low:0,mn:0,mok:0,mof:0,A:[0,0],B:[0,0]});
      if(mk){s.mn++;s.mok+=o.ok;s.mof+=o.of}
      if(!in60)return;s.ok+=o.ok;s.of+=o.of;s.n++;if(o.ok/o.of<.6)s.low++;
      const w=at>=now-30*DAY?s.A:s.B;w[0]+=o.ok;w[1]+=o.of})});
  const pc=(a,b)=>Math.round(a/b*100),O={};
  Object.values(S).forEach(s=>{const weak=s.mn>=2&&pc(s.mok,s.mof)<60;if(!weak&&!s.n)return;
    const lab=weak?'weak':s.n<2||s.of<8?'few':s.low>=2&&pc(s.ok,s.of)<60?'maybe':'good',show=weak?[s.mok,s.mof,s.mn,1]:[s.ok,s.of,s.n,0],c=s.A[1]>=20&&s.B[1]>=20;
    O[s.t]={t:s.t,lab,show,pc:pc(show[0],show[1]),ok:s.ok,of:s.of,m:c?pc(...s.A):null,pm:c?pc(...s.B):null}});
  return O}
const LAB={weak:'Zaif joy',maybe:'Ehtimoliy zaif joy',few:'Ma’lumot yetarli emas'};
/* tags, types, labels: also read by Ustoz paneli 2.0 (js/ustoz2.js), so both pages say the same */
const MB={day0,sched,move,dueNow,skill,tag,can,today,types,labels:LAB,tags:()=>TAGS,setTags:t=>{TAGS=t}};
if(typeof module!=='undefined'&&module.exports){module.exports=MB;return}
window.MB=MB;

/* ---------- this phone ---------- */
const NS='edunest_mlb:',get=k=>{try{return localStorage.getItem(NS+k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(NS+k,v)}catch(e){}};
const jget=(k,d)=>{try{return JSON.parse(get(k)||'null')||d}catch(e){return d}};
const queue=id=>jget('mb:q:'+id,[]);   /* reviews not on the server yet */
const uniq=L=>{const s={};return L.filter(v=>{const k=v&&v[0]+'|'+v[1];return v&&!s[k]&&(s[k]=1)})};
const saved=id=>jget('mb:rv:'+id,[]),known=id=>uniq(saved(id).concat(queue(id))),
  keep=(id,L)=>put('mb:rv:'+id,JSON.stringify(uniq(saved(id).concat(L)).sort((a,b)=>a[1]-b[1]).slice(-3000)));
/* Xatolarim's own practice (kept on this phone only): what was put right there counts as a review too, and goes to the server once */
function legacy(id){const L=jget('xato:'+id,{}),by={};known(id).forEach(v=>{(by[v[0]]=by[v[0]]||[]).push(+v[1])});
  return Object.keys(L).filter(k=>L[k]&&+L[k].at&&!(by[k]||[]).some(t=>Math.abs(t-L[k].at)<5000)).map(k=>[k,+L[k].at,1])}
const all=id=>known(id).concat(legacy(id));
async function send(url,id,t){const b=queue(id).concat(legacy(id)).slice(0,300);if(!b.length)return;
  try{const j=await (await fetch(url,{method:'POST',keepalive:b.length<200,body:JSON.stringify({action:'revput',id,t,rv:b})})).json();
    if(j&&j.ok){const S=new Set(b.map(v=>v.join()));keep(id,b);put('mb:q:'+id,JSON.stringify(queue(id).filter(v=>!S.has(v.join()))))}}catch(e){}}

/* ================= takror.html ================= */
if(/\/takror\.html$/.test(location.pathname)){
  if(!/xato/.test(location.hash))location.replace('#xato');
  const F0=window.fetch.bind(window);let on=false,topic=-1,cu='';
  window.fetch=async function(u,o){
    if(typeof u!=='string'||u.indexOf('?action=myans')<0)return F0(u,o);
    cu=u.split('?')[0];hook();   /* cu first: hook() sends what waited on this phone */
    try{const r=await F0(u.replace('?action=myans','?action=coach'),o),j=await r.clone().json();
      if(j&&(j.ok===false||Array.isArray(j.r))){if(Array.isArray(j.rv))keep(UID,j.rv);return r}}
    catch(e){if(e&&e.name==='AbortError')throw e}
    return F0(u,o)};   /* an older server, or no answer: Xatolarim's own request (it has its own offline copy) */
  /* called from js/mashq.js's own boot, so its functions are all there; only Xatolarim's list and practice are replaced, on this page only */
  function hook(){if(on)return;on=true;
    const build=xBuild,check=xCheck,end=xEnd,draw=xDraw,TT=()=>{document.querySelector('#ttl').textContent='Takrorlash'},skips=()=>jget('mb:sk:'+UID,{});
    let left=0;
    document.head.insertAdjacentHTML('beforeend','<style>.mbx .xb-f button{min-height:44px}.mbx .xg-h{cursor:default}.mbx .xg-h::after{content:none}.mbx .xb-note a{color:inherit;font-weight:700}</style>');
    window.xSum=function(){};   /* the numbers on Tahlil's Xatolarim card stay Xatolarim's */
    window.xBuild=function(rows){build(rows);const now=Date.now(),A=all(UID),L=pool(sched(rows,A,now),A,now,skips()),K={};L.forEach((e,i)=>{K[e.key]={i,step:e.step}});
      left=Math.max(0,CAP-seen(A,now).size);
      XB.G.forEach(g=>{g.E=g.E.filter(e=>K[e.key]);g.E.forEach(e=>{e.fixed=false;e.i=K[e.key].i;e.step=K[e.key].step})});XB.G=XB.G.filter(g=>g.E.length)};
    const tpOf=e=>{const t=tag(e.d,e.x,e.n);return t?t[1]:-1};
    const pick=()=>{const L=[];XB.G.filter(g=>xSkOk(g)).forEach(g=>g.E.forEach(e=>{if(!e.fixed&&!e.off&&(topic<0||tpOf(e)===topic))L.push([g,e])}));return L.sort((a,b)=>a[1].i-b[1].i)};
    window.xPrac=function(){const L=pick().slice(0,left||CAP);XB.run={L,pos:-1,ok:0,done:0,skip:0};scrollTo(0,0);xNext()};
    window.xDraw=function(){draw();TT()};
    window.xCheck=function(v){const R=XB.run,was=R&&R.K;check(v);if(!R||was||!R.K)return;const e=R.L[R.pos][1];e.off=1;
      const q=queue(UID);q.push([e.key,Date.now(),R.K.ok?1:0]);put('mb:q:'+UID,JSON.stringify(q));left=Math.max(0,left-1);
      const b=document.querySelector('#xpfb b');if(b&&R.K.ok)b.textContent=e.step>=4?'✓ To‘g‘ri! Bu savolni o‘rgandingiz.':'✓ To‘g‘ri! '+IV[e.step]+' kundan keyin yana so‘raladi.';
      else if(b)b.textContent='✗ Xato. Ertaga yana so‘raladi.';
      send(cu,UID,SESSION.t)};
    window.xEnd=function(){const R=XB.run,S=skips();   /* what the player could not ask is left out from now on */
      R.L.forEach(([g,e])=>{if(e.off||!g.Dst||g.Dst==='err')return;e.off=1;S[e.key]=1});put('mb:sk:'+UID,JSON.stringify(S));
      end();TT();const h=document.querySelector('.xp-end h2'),p=document.querySelector('.xp-end p');
      if(h&&R.done)h.textContent=R.ok===R.done?'Barakalla! Hammasi to‘g‘ri':R.done+' ta savoldan '+R.ok+' tasi to‘g‘ri';
      if(p)p.textContent=R.done?'To‘g‘ri javob bergan savollaringiz 3, 7 va 14 kundan keyin yana so‘raladi. Xato qilganlaringiz ertaga qaytadi.':'Bu savollarni o‘z sahifasida ishlash kerak.';
      const f=document.querySelector('#footin');f.innerHTML='<button class="alt" id="xpb">Ro‘yxat</button><button id="mbh">Bosh sahifa →</button>';
      f.querySelector('#xpb').onclick=()=>{xList();scrollTo(0,0)};f.querySelector('#mbh').onclick=()=>{location.href='./#/me'}};
    window.xList=function(){XB.run=null;const $=s=>document.querySelector(s);$('#foot').hidden=true;document.title='EDUNEST · Takrorlash';$('#ttl').textContent='Takrorlash';$('#sub').textContent='Xatolar 1, 3, 7 va 14 kundan keyin qaytadi';
      const E=XB.G.flatMap(g=>g.E.filter(e=>!e.off).map(e=>[g,e])),inSk=E.filter(([g])=>XB.sk==='all'||g.sk===XB.sk),sks=['L','R','G','V','O'].filter(k=>E.some(([g])=>g.sk===k)),tn={};
      inSk.forEach(([,e])=>{const t=tpOf(e);if(t>=0)tn[t]=(tn[t]||0)+1});const tps=Object.keys(tn).map(Number).sort((a,b)=>tn[b]-tn[a]);if(topic>=0&&!tn[topic])topic=-1;
      const L=pick(),n=Math.min(L.length,left||CAP),done=!left;
      const gs={};L.forEach(([g])=>{(gs[g.gk]=gs[g.gk]||{g,n:0}).n++});
      $('#main').innerHTML=`<div class="xb mbx"><section class="xb-hero"><h1>${!E.length?'Bugun takrorlash yo‘q 👏':done?'Bugungi takrorlash bajarildi 👏':'Bugun takrorlash'}</h1><p>${!E.length?'Qaytish kuni kelgan xatongiz yo‘q. Ertaga yana tekshiring yoki yangi mashq ishlang.':'Oldin xato qilgan savollaringiz. To‘g‘ri javob bersangiz, keyingi safar kechroq qaytadi; xato bo‘lsa, ertaga.'}</p>
        ${n?`<button type="button" class="xb-go" id="xgo">${done?'Yana ishlash':'Boshlash'} · ${n} ta savol</button>`:''}</section>
        ${sks.length>1?`<nav class="xb-f" aria-label="Ko‘nikma">${['all',...sks].map(k=>`<button type="button" data-sk="${k}" aria-pressed="${XB.sk===k}">${k==='all'?'Hammasi':XSKN[k]} <small>${k==='all'?E.length:E.filter(([g])=>g.sk===k).length}</small></button>`).join('')}</nav>`:''}
        ${tps.length>1?`<nav class="xb-f" aria-label="Mavzu">${[-1,...tps].map(t=>`<button type="button" data-tp="${t}" aria-pressed="${topic===t}">${t<0?'Barcha mavzular':esc(TAGS.topics[t])}${t<0?'':` <small>${tn[t]}</small>`}</button>`).join('')}</nav>`:''}
        ${Object.values(gs).map(o=>`<div class="xg"><div class="xg-h"><span class="xg-ic" style="--sc:${XSKC[o.g.sk]}" aria-hidden="true">${o.g.sk==='O'?'•':o.g.sk}</span><span class="xg-t"><b>${esc(xTitle(o.g))}</b><small>${XSKN[o.g.sk]}</small></span><span class="xg-n">${o.n}</span></div></div>`).join('')}
        <p class="xb-note">Barcha xatolaringiz, javoblari va tahlili: <a href="mashq.html#xato">Xatolarim</a></p></div>`;
      watermark()};
    document.addEventListener('click',e=>{const t=e.target.closest('[data-tp]');if(t){topic=+t.dataset.tp;xList()}});
    send(cu,UID,SESSION.t)}
  return}

/* ================= index.html: the home and Tahlil ================= */
if(typeof G3!=='undefined'&&G3)return;
const isS=()=>U&&U.role==='student'&&U.t;
const TY=()=>TAGS?TAGS.types:{};
let C=null,Cid='',busy=false,wait=0;   /* C: what the coach knows, small, also kept on this phone: the page is drawn at once */
const data=()=>{if(Cid!==U.id){Cid=U.id;C=jget('mb:c:'+U.id,null);wait=0}return C};
const open_=t=>t&&!t.finished&&t.total,urlOf=(t,i)=>t.booster?'#/me/b/'+(i+1):'#/me/a/'+encodeURIComponent(t.aid)+'/open/'+i;
/* the student's own map for a question type: that exam part's (practiceFor), the irregular verbs table, else the skill's next map */
function practice(ty,T,any){const y=TY()[ty];if(!y)return null;
  const t=y[1]?practiceFor(y[0],y[1],T):ty==='V_verb3'?T.find(x=>!x.booster&&x.steps.some(s=>/[#&]d=iv1&/.test(s.l||''))):nextFor(y[0],T);return t&&(any||open_(t))?t:null}
const basis=s=>`${s.show[2]} ta ${s.show[3]?'mockda':'natijada'} ${s.show[0]}/${s.show[1]} to‘g‘ri`;
const role=(k,t,s)=>k+(t.total>1?' · '+s.t:'');   /* a map of one step: its name is the map's own */
/* the day's plan is made once a day and stays: a finished task gets its tick, no new one takes its place */
function plan(p,T){const c=data();if(!c)return null;const now=Date.now(),day=day0(now),k='mb:p:'+U.id,rv=all(U.id),dn=seen(rv,now).size,fresh=day0(c.t)===day;
  const due=today(move(c.L||[],rv,c.t,now),rv,now,jget('mb:sk:'+U.id,{})).length;
  let S=jget(k,null);
  if(!S||S.day!==day||(fresh&&!S.f)){S={day,f:fresh?1:0,rev:due+dn>0?1:0,A:[]};   /* f: made from today's answers; a plan made from yesterday's copy is made again once they are here */
    const W=Object.values(c.ty||{}).filter(s=>s.lab==='weak'||s.lab==='maybe').sort((a,b)=>(a.lab==='weak'?0:1)-(b.lab==='weak'?0:1)||a.pc-b.pc);
    for(const s of W){const t=practice(s.t,T);if(t){S.A.push({k:'weak',aid:t.aid,i:t.cur,ty:s.t,why:`${LAB[s.lab]}: ${SKN[TY()[s.t][0]]}${TY()[s.t][1]?' Part '+TY()[s.t][1]:''}, «${TY()[s.t][2]}». ${s.show[3]?'':'Oxirgi 60 kunda '}${basis(s)}.`});break}}
    const used=S.A.map(a=>a.aid),pk=nextPick(T.filter(t=>!used.includes(t.aid)),p);
    if(pk)S.A.push({k:'next',aid:pk.t.aid,i:pk.t.cur,why:pk.why});
    if(!S.rev&&!S.A.some(a=>a.k==='weak'))return null;   /* too little data: today's old card */
    put(k,JSON.stringify(S))}
  else if(!S.rev&&due)S.rev=1;
  const R=[];
  if(S.rev)R.push({done:!due,href:'takror.html#xato',t:'Xatolarni takrorlash',sub:due+' ta savol',why:'Bu savollarda oldin xato qilgansiz. Savol 1, 3, 7 va 14 kundan keyin qayta so‘ralsa, javobi esda qoladi.'});
  S.A.forEach(a=>{const t=T.find(x=>x.aid===a.aid),s=t&&t.steps[a.i];if(!s)return;
    R.push({done:!!s.done,href:urlOf(t,a.i),t:t.title,sub:role(a.k==='weak'?'Mashq':'Keyingi qadam',t,s),why:a.k==='weak'?a.why:WHY[a.why]+'.'})});
  if(!R.length)return null;
  if(R.every(r=>r.done)){const pk=nextPick(T,p);if(!pk)return null;const t=pk.t;   /* all done: praise and one next step */
    return{all:1,R:[{href:urlOf(t,t.cur),t:t.title,sub:role('Keyingi qadam',t,t.steps[t.cur]),why:WHY[pk.why]+'.'}]}}
  return{R}}
MB.home=function(p,T){if(!isS())return '';load(p);let o=null;try{o=plan(p,T)}catch(e){}if(!o)return '';
  const w=!!MB.why;
  return `<section class="mbp${w?' w':''}" aria-label="Bugungi reja"><div class="mbp-h"><h2>${o.all?'Bugungi reja bajarildi 👏':'Bugungi reja'}</h2><button type="button" data-mbw aria-expanded="${w}">Nega shu?</button></div>
    <ol>${o.R.map(r=>{const b=`<i aria-hidden="true">${r.done?'✓':'→'}</i><span><b>${esc(r.t)}</b><small>${r.done?'Bajarildi':esc(r.sub)}</small></span>`;
      return `<li>${r.done?`<div class="mbp-r dn">${b}</div>`:`<a class="mbp-r" href="${r.href}">${b}</a>`}<p class="mbp-w">${esc(r.why)}</p></li>`}).join('')}</ol></section>`};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-mbw]');if(!b)return;MB.why=!MB.why;b.closest('.mbp').classList.toggle('w',MB.why);b.setAttribute('aria-expanded',String(MB.why));if(typeof sfx==='function')sfx('tap')});
/* fresh answers when a new result came in, on a new day, and else at most every 10 minutes; the page is touched only when something on it changes */
const newest=p=>(p.res||[]).reduce((m,r)=>Math.max(m,+r.at||0),0);
async function load(p){const c=data(),id=U.id,t=U.t,now=Date.now(),s=newest(p);
  if(busy||now<wait||(c&&c.s===s&&now-c.t<6e5&&day0(c.t)===day0(now)))return;busy=true;wait=now+6e4;
  try{const j=await cget({action:'coach',id,t},20000);
    if(j&&j.ok&&Array.isArray(j.r)&&U&&U.id===id){if(Array.isArray(j.rv))keep(id,j.rv);
      C={t:now,s,ty:types(j.r,now),L:sched(j.r,all(id).filter(v=>+v[1]<=now),now).filter(e=>e.step&&can(e)).map(e=>({key:e.key,k:e.k,d:e.d,x:e.x,n:e.n,step:e.step,due:e.due,wrong:e.wrong}))};
      put('mb:c:'+id,JSON.stringify(C));wait=0;send(CLOUD_URL,id,t);redraw()}}
  catch(e){}finally{busy=false}}
function redraw(){if(!P||!isS())return;const T=tracks(P),old=document.querySelector('.ob-stage>.mbp,.ob-stage>.as-next');
  if(ui.stab==='home'&&old){const h=obNextHTML(P,T),b=document.createElement('div');b.innerHTML=h;const n=b.firstElementChild;if(n&&n.outerHTML!==old.outerHTML)old.replaceWith(n)}
  const s=document.querySelector('#mbT');if(ui.stab==='tahlil'&&s)s.innerHTML=weakH(T)}
/* Tahlil: question types, the weakest first, one tap to the practice */
function weakH(T){const c=data(),L=Object.values((c&&c.ty)||{}).filter(s=>TY()[s.t]);if(!L.length)return '';
  const O={weak:0,maybe:1,good:2,few:3};L.sort((a,b)=>O[a.lab]-O[b.lab]||a.pc-b.pc);
  const bad=s=>s.lab==='weak'||s.lab==='maybe',row=s=>{const y=TY()[s.t],few=s.lab==='few';
    return `<div class="tlp-r${s.lab==='weak'?' weak':''}"><span class="tlp-l"><b>${esc(y[2])}${LAB[s.lab]?` <i class="tlp-tag${s.lab==='weak'?' w':''}">${LAB[s.lab]}</i>`:''}</b><small>${SKN[y[0]]}${y[1]?' · Part '+y[1]:''} · ${basis(s)}</small></span>${few?'':barHTML(s.pc)}<em>${few?'':s.pc+'%'}</em></div>${s.pm!=null?`<p class="mbt-m">Oxirgi 30 kun: ${s.m}% · undan oldingi 30 kun: ${s.pm}%</p>`:''}`};
  const A=[],B=L.filter(s=>!bad(s));   /* weak types with the same practice map share its button */
  L.filter(bad).forEach(s=>{const t=practice(s.t,T,1),g=t&&A.find(x=>x.t&&x.t.aid===t.aid);g?g.S.push(s):A.push({t,S:[s]})});
  return `<section class="card tls mbts"><div class="tls-h"><div><h2>Savol turlari</h2><small>mocklar va oxirgi 60 kundagi natijalaringiz bo‘yicha</small></div></div>
    ${A.length?A.map(({t,S})=>`<div class="mbt">${S.map(row).join('')}${t?`<a class="btn red" href="${t.cur<0?'#/me/a/'+encodeURIComponent(t.aid):urlOf(t,t.cur)}">Mashq qilish: ${esc(t.title)} <span aria-hidden="true">→</span></a>`:''}</div>`).join(''):'<p class="tlw ok">Hozircha zaif savol turi topilmadi.</p>'}${B.length?`<details class="mbt-d"><summary>Boshqa savol turlari (${B.length})</summary>${B.map(s=>`<div class="mbt">${row(s)}</div>`).join('')}</details>`:''}</section>`}
MB.tahlil=function(p,T){if(!isS())return '';load(p);return `<div id="mbT">${weakH(T)}</div>`};
/* the page may be drawn already (from this phone's copy) by the time this file is here: put the plan in now */
try{if(P&&isS()){load(P);redraw()}}catch(e){}
})();
