class Work extends BActivity {
    activityName = "work";

    static _workTriggeredCount = 0;
    static _workDescriptions = [

    ];
}

class WorkTransition1 extends Work {
    content = `The rules grow regularly. No: Others. Deaths (not anymore). <s>Past events</s> (too hypocritical). Politics. <s>Lesser beings</s> Non-sapients (shit, sorry). You may need to leave abruptly. Do not return for at least 4 full machinas.
The rules temper the torrent, maintain the mystique. Currency, compels their relaxation.
The rules dissolve in the face of loneliness.`;
}

class WorkFitch extends Work {
    static fitchColor = "#DBF";
    
    content = `You open your door. There is nobody in sight.
    "<span style="color: ${WorkFitch.fitchColor}">Greetings.</span>"
    At the lower limits of your sight, a little white creature rears onto its hind legs. Pink eyes peer upwards atop a pointed snout.`;
}

class WorkFitchStart extends Work {
    content = `The lesser- the, uplifted creature hops onto the client's chair and places its forepaws upon the table, standing on its hind legs. It calls itself Fitch.
    It's... cute. Nonetheless, you need payment.
    
    Fitch places its left paw firmly atop the right and in a swift motion, degloves it. The prosthetic beneath is advanced, its fur sheath lays deflated upon the table.
    Fitch opens a panel in the metal, and dispenses too much money upon the table. You take what is necessary, as it efficiently grabs and reclaims tokens with its teeth.`;
    
    content2 = `It presents its glove for channelling.`
}

class WorkMagmaDragon extends Work {
    
}