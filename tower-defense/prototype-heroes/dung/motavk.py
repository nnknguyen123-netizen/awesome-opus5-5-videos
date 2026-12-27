K="Single game weapon asset concept render: {mo}\nExactly one object, {huong}, seen exactly from the {mat}, perfectly flat orthographic view, the whole object fully visible with a clear margin on every side, centered. High-end stylized 3D game asset, AAA fantasy game, crisp engraved details, rich hand-painted materials, sharp focus. Flat even neutral studio lighting, no cast shadow. Plain uniform light grey background. No hands, no character, no text, no watermark."
D='standing perfectly vertical'; N='lying perfectly horizontal'
V={
 'v_seraphine':(D,'front',"a tall holy staff, straight ivory-white shaft with thin golden rings, golden winged sunburst head holding a round glowing blue gem, small golden spike at the bottom."),
 'v_volkar':(D,'front',"a tall heavy thunder staff, dark navy steel shaft with silver bands, silver crown-shaped claw head holding a large jagged glowing electric-blue crystal, silver spike at the bottom."),
 'v_yselda':(D,'front',"a tall ice staff, pale frosted silver shaft, head made of a cluster of sharp translucent blue ice crystals inside a silver crescent, small ice spike at the bottom."),
 'v_vesna':(D,'front',"a short assassin dagger, wide curved black steel blade pointing up with a glowing purple edge, small silver crossguard, black leather wrapped grip, silver pommel."),
 'v_torvald':(D,'front',"a huge two-handed battle axe, long thick wooden handle wrapped in leather, massive double-bladed iron axe head with engraved knotwork and worn sharp edges at the top, iron pommel at the bottom."),
 'v_borin':(N,'side',"a short dwarven hand cannon, muzzle pointing to the right, thick brass and dark iron barrel with wide flared muzzle, wooden stock with a trigger grip on the left, brass gears and rivets."),
 'v_elara':(D,'side',"an elegant elven longbow without any bowstring, wooden recurve limbs carved with leaves and vines, golden tips, green leather wrapped grip exactly in the middle, limbs curving to the right."),
 'v_roland':(D,'front',"a knight arming sword, blade pointing up, wide straight polished steel blade with a central groove, golden crossguard with a lion head, blue leather grip, round golden pommel with a blue gem."),
 'v_khien':(D,'front',"a large knight kite shield, polished steel with a thick golden rim, royal blue field and an engraved golden lion emblem in the center."),
 'v_finn':(D,'front',"a long infantry spear, straight wooden shaft, broad leaf-shaped polished steel spearhead at the top with a small dark red cloth ribbon tied under it, steel cap at the bottom."),
 'v_mira':(D,'front',"a round glass alchemy flask filled with glowing green bubbling liquid, short neck with a cork stopper, brass ring and a small leather strap around the neck."),
 'v_tobin':(N,'side',"a hunting crossbow seen from the side, bolt pointing to the right, carved wooden stock with trigger, steel fittings, steel bow arm, loaded with one steel-tipped bolt."),
}
P={k:K.format(huong=a,mat=b,mo=c) for k,(a,b,c) in V.items()}
