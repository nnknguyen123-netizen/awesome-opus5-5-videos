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
 ('borin',None,[('v_borin','r',1.0,.27,(0,0,-90),_d)]),('elara',None,[('v_elara','l',1.55,.55,(90,0,180),(.1,0,0))]),
 ('roland',None,[('v_roland','r',1.25,.09,_d,_d),('v_khien','l',1.0,.5,_d,(0,0,.06))]),('finn',None,[('v_finn','r',2.35,.45,_d,_d)]),
 ('mira',_r,[('v_mira','r',.36,.72,_d,_d)]),('tobin',None,[('v_tobin','r',.9,.17,(-90,-90,0),_d)])):
    KIEU[_k]['vk']=_vk
    if _nam: KIEU[_k]['nam']=_nam
# trùm đi bộ
KIEU.update({
 'chua':dict(vang=.7,thep=.7,sang=[(0,10,205,185)],choang=((40,10,8),(120,30,20),1,.95),vk=[('v_chua','r',1.75,.30,_d,_d)]),
 'golem':dict(vang=.35,thep=0,sang=[(76,100,110,135)],nam=_r|{'r':0},vk=[]),
 'moc':dict(vang=0,thep=0,sang=[(8,27,185,190)],nam=_r|{'r':0},vk=[]),
 'tuky':dict(vang=0,thep=.75,sang=[(92,118,105,175)],choang=((6,14,34),(28,58,110),1,1.0),vk=[('v_tuky','r',2.0,.13,_d,_d)]),
 'quy':dict(vang=0,thep=.7,sang=[(3,28,190,185)],vk=[('v_quy','r',1.75,.28,_d,_d)]),
})
