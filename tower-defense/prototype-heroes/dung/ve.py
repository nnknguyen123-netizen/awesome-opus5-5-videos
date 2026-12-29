# nét riêng từng tướng: kim loại, chỗ tự sáng [sắc từ, sắc đến, đậm, sáng], áo choàng (màu tối, màu sáng, rách, dài)
KIEU={
 'seraphine':dict(vang=.75,thep=0,sang=[(95,125,150,130)],choang=((150,140,120),(250,244,230),0,1.0)),
 'elara':dict(vang=0,thep=0,sang=[]),
 'volkar':dict(vang=0,thep=.75,sang=[(88,118,130,170)],choang=((14,20,60),(52,78,170),0,1.0,(170,180,196))),
 'yselda':dict(vang=0,thep=.55,sang=[(88,112,140,190)],choang=((110,150,190),(225,242,252),0,1.0,(196,216,234))),
 'vesna':dict(vang=0,thep=.4,sang=[(125,155,120,150)],choang=((14,10,20),(58,34,82),1,.8)),
 'torvald':dict(vang=0,thep=.6,sang=[]),'borin':dict(vang=.75,thep=.5,sang=[]),
 'roland':dict(vang=.75,thep=.85,sang=[],choang=((14,30,88),(44,88,190),0,1.0)),
 'finn':dict(vang=0,thep=.75,sang=[]),'mira':dict(vang=.6,thep=0,sang=[(38,75,130,140)]),'tobin':dict(vang=0,thep=.4,sang=[]),
}
_r={'l':0,'r':1}; _d=(0,0,0)   # vũ khí: (tệp, bàn tay, dài, gốc nắm 0..1, xoay độ, dời)
for _k,_nam,_vk in(
 ('seraphine',_r,[('v_seraphine','r',2.15,.5,_d,_d)]),('volkar',_r,[('v_volkar','r',2.2,.5,_d,_d)]),('yselda',_r,[('v_yselda','r',2.1,.5,_d,_d)]),
 ('vesna',None,[('v_vesna','r',.66,.17,_d,_d),('v_vesna','l',.66,.17,_d,_d)]),('torvald',None,[('v_torvald','r',1.8,.32,_d,_d)]),
 ('borin',None,[('v_borin','r',1.0,.27,(0,0,-90),_d)]),('elara',None,[('v_elara','l',1.55,.50,(90,0,180),(.1,0,0))]),
 ('roland',None,[('v_roland','r',1.25,.09,_d,_d),('v_khien','l',1.0,.5,_d,(0,0,.06))]),('finn',None,[('v_finn','r',2.35,.45,_d,_d)]),
 ('mira',_r,[('v_mira','r',.36,.72,_d,_d)]),('tobin',None,[('v_tobin','r',.9,.17,(-90,-90,0),_d)])):
    KIEU[_k]['vk']=_vk
    if _nam: KIEU[_k]['nam']=_nam
# trùm đi bộ
KIEU.update({
 'chua':dict(vang=.7,thep=.7,sang=[(0,10,205,185)],choang=((40,10,8),(120,30,20),1,.95),vk=[('v_chua','r',1.75,.30,_d,_d)]),
 'golem':dict(vang=.35,thep=0,sang=[(76,100,110,135)],nam=_r|{'r':0},vk=[]),
 'moc':dict(vang=0,thep=0,sang=[(8,27,185,190)],nam=_r|{'r':0},vk=[]),
 'tuky':dict(vang=0,thep=.75,sang=[(92,118,105,175)],choang=((6,14,34),(28,58,110),1,1.0),vk=[('v_tuky','r',2.0,.30,_d,_d)]),
 'quy':dict(vang=0,thep=.7,sang=[(3,28,190,185)],vk=[('v_quy','r',1.75,.28,_d,_d)]),
})
# dạng thức tỉnh 5 sao: thân mới <tên>5, vũ khí v5_*. Số đo vũ khí theo bản thường, to hơn một chút
_V=lambda k,f=1.12:[(('v5_'+a.split('_')[1]),q,round(l*f,3),g,x,o) for a,q,l,g,x,o in KIEU[k]['vk']]
KIEU.update({
 'ignar5':dict(vang=.8,thep=.45,sang=[(4,24,190,190)],choang=((60,8,6),(170,26,16),1,1.0),vk=[('v5_ignar','r',2.1,.16,_d,_d)]),
 'volkar5':dict(vang=.8,thep=.7,sang=[(88,118,130,180)],choang=((8,12,46),(30,52,150),0,1.0),nam=_r,vk=_V('volkar')),
 'seraphine5':dict(vang=.85,thep=.5,sang=[(95,125,150,140)],choang=((150,140,120),(250,244,230),0,1.0),nam=_r,vk=_V('seraphine')),
 'yselda5':dict(vang=0,thep=.65,sang=[(88,112,140,200)],choang=((12,34,96),(60,130,220),0,1.0),nam=_r,vk=_V('yselda')),
 'vesna5':dict(vang=0,thep=.6,sang=[(125,155,120,160)],choang=((14,8,24),(70,34,110),1,.9),vk=_V('vesna',1.2)),
 'torvald5':dict(vang=.8,thep=.65,sang=[(4,22,190,200)],choang=((40,20,10),(110,60,30),1,.8),vk=_V('torvald')),
 'borin5':dict(vang=.8,thep=.6,sang=[(6,24,200,215)],vk=_V('borin',1.32)),
 'elara5':dict(vang=.8,thep=.3,sang=[(45,85,150,170)],choang=((8,40,20),(30,120,60),0,.9),vk=_V('elara',1.1)),
 'roland5':dict(vang=.85,thep=.8,sang=[(92,118,190,215)],choang=((14,30,88),(44,88,190),0,1.0),vk=_V('roland')),
 'finn5':dict(vang=.85,thep=.7,sang=[],choang=((60,8,8),(170,26,20),0,.9),vk=_V('finn',1.08)),
 'mira5':dict(vang=.8,thep=.2,sang=[(38,80,140,150)],nam=_r,vk=_V('mira',1.6)),
 'tobin5':dict(vang=.6,thep=.6,sang=[(10,26,200,215)],vk=_V('tobin',1.4)),
})
# sáu tướng thêm sau và lính xương
KIEU.update({
 'morwen':dict(vang=0,thep=.55,sang=[(80,98,120,150)],choang=((4,14,18),(16,58,62),1,.95,(170,180,170)),nam=_r,vk=[('v_morwen','r',2.25,.45,_d,_d)]),
 'kaelis':dict(vang=.8,thep=0,sang=[],choang=((44,18,80),(120,70,180),0,1.0),nam=_r,vk=[('v_kaelis','r',.95,.2,_d,_d)]),
 'raiden':dict(vang=.6,thep=.6,sang=[(22,34,170,200)],choang=((8,10,34),(26,34,96),1,.7),vk=[('v_raiden','r',1.75,.14,_d,_d)]),
 'freya':dict(vang=0,thep=.7,sang=[],vk=[('v_freya','r',1.0,.16,_d,_d)]),
 'gideon':dict(vang=.6,thep=.75,sang=[],vk=[('v_gideon','r',1.15,.2,_d,_d)]),
 'lyra':dict(vang=.75,thep=0,sang=[],choang=((24,60,34),(70,140,80),0,.75),vk=[('v_lyra','l',.9,.12,(90,0,0),_d)]),
 'xuong':dict(vang=0,thep=.55,sang=[(78,98,130,160)],vk=[('v_xuong','r',1.05,.13,_d,_d)]),
})
KIEU.update({
 'morwen5':dict(vang=.85,thep=.6,sang=[(78,98,120,170)],choang=((2,10,14),(10,52,58),1,1.0,(212,170,80)),nam=_r,vk=_V('morwen')),
 'kaelis5':dict(vang=.85,thep=.4,sang=[(125,155,120,190)],choang=((44,14,90),(120,60,200),0,1.0,(222,180,90)),nam=_r,vk=_V('kaelis',1.35)),
 'raiden5':dict(vang=.85,thep=.65,sang=[(22,34,180,225)],choang=((8,8,14),(34,36,60),1,.85,(222,180,70)),vk=_V('raiden')),
 'freya5':dict(vang=0,thep=.8,sang=[(92,112,130,205)],choang=((20,50,110),(90,150,215),1,.95,(214,226,238)),vk=_V('freya',1.3)),
 'gideon5':dict(vang=.7,thep=.75,sang=[(5,22,200,215)],vk=_V('gideon',1.3)),
 'lyra5':dict(vang=.85,thep=.3,sang=[(0,6,200,215)],choang=((80,10,16),(180,34,40),0,.95,(226,184,90)),vk=[('v5_lyra','l',1.12,.17,(90,0,0),_d)]),
})
# bốn tướng bù hệ
KIEU.update({
 'halvar':dict(vang=0,thep=.8,sang=[(92,112,120,215)],vk=[('v_halvar','r',1.05,.13,_d,_d),('v_khienbang','l',1.32,.5,_d,(0,0,.06))]),
 'pyrra':dict(vang=.85,thep=0,sang=[(4,20,215,225)],choang=((70,10,6),(200,60,20),0,1.0),nam=_r,vk=[('v_pyrra','r',2.2,.5,_d,_d)]),
 'zaira':dict(vang=.6,thep=.4,sang=[(120,155,120,190)],choang=((30,12,60),(110,70,200),1,.8),nam=_r,vk=[('v_zaira','r',2.3,.47,_d,_d)]),
 'malrik':dict(vang=0,thep=.5,sang=[(172,180,200,190),(0,4,200,190)],choang=((8,6,8),(96,10,20),1,1.0,(150,30,36)),nam=_r,vk=[('v_malrik','r',2.2,.5,_d,_d)]),
})
KIEU.update({
 'halvar5':dict(vang=.8,thep=.8,sang=[(92,114,140,215)],choang=((10,30,84),(70,140,220),0,1.0,(222,190,110)),vk=_V('halvar',1.14)),
 'pyrra5':dict(vang=.9,thep=.3,sang=[(6,20,215,232)],choang=((90,10,6),(230,80,20),0,1.0,(236,184,80)),nam=_r,vk=_V('pyrra')),
 'zaira5':dict(vang=.85,thep=.4,sang=[(120,155,120,200)],choang=((28,10,70),(120,70,220),1,1.0,(226,184,90)),nam=_r,vk=_V('zaira',1.08)),
 'malrik5':dict(vang=.85,thep=.5,sang=[(172,180,200,190),(0,4,200,190)],choang=((8,4,8),(120,10,20),1,1.0,(212,168,80)),nam=_r,vk=_V('malrik')),
})
