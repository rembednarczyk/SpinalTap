import re
R='src/renderer/'
def sub(f,pairs):
    s=open(R+f).read()
    for a,b in pairs:
        assert s.count(a)==1,(f,a[:60],s.count(a)); s=s.replace(a,b)
    open(R+f,'w').write(s)
s=open(R+'activity-props.ts').read()
i=s.index('/** Where a phone lies in'); j=s.index('/** Beyond this distance from the camera the held')
s=s[:i]+'''/** Where a phone lies in a model's right hand, and how the hand goes round it. */
export interface PhoneHold extends Grip {
  /** The spot under the phone's middle on a hand whose `palmLength` is `HAND`, going with the hand's size, and how far out of it the middle is. */
  readonly hand: readonly [number, number, number];
  readonly lift: number;
  /** The ways across the phone and out of its screen. */
  readonly wide: readonly [number, number, number];
  readonly screen: readonly [number, number, number];
}

const HAND = 0.0553;
/**
 * How the right hand of a model that types holds its phone (G-2032), in the forearm's axes from the wrist (-Y to the fingers, -X out of the
 * palm, +Z to the thumb), in metres: across the fingers, the screen before the eyes and the thumb over it as the clip moves it.
 */
export const TYPING_HOLD: PhoneHold = { hand: [-0.027, -0.108, 0], lift: 0.0054, wide: [0.29, 0.96, -0.06], screen: [-0.89, 0.29, 0.36], fingers: [0.14, 0.2, 0.3, 0.32], thumb: 0.5 };
/** The hold of a figure that types on its phone; null for one in a call, whose clip brings the hand too near the cheek for it (G-2174): the clip's fingers, and the phone where the other things are. */
export const phoneHoldOf = (rig: CharacterRig): PhoneHold | null => (typesOnPhone(rig) ? TYPING_HOLD : null);

'''+s[j:]
open(R+'activity-props.ts','w').write(s)
sub('activity-props.ts',[('''    if (kind !== "phone") return retarget.holdInRightHand(node, new Vector3(0, -0.05, 0));
    const hold = phoneHoldOf(rig);
''','''    const hold = kind === "phone" ? phoneHoldOf(rig) : null;
    if (!hold) return retarget.holdInRightHand(node, new Vector3(0, -0.05, 0));
'''),('''    const [x, y, z] = hold.phone;
''',''),('''    phone!.position.set(...hold.hand).scaleInPlace(retarget.palmLength / HAND);
    phone!.position.subtractInPlace(wide.scale(x)).subtractInPlace(long.scale(y)).subtractInPlace(screen.scale(z));
''','''    phone!.position.set(...hold.hand).scaleInPlace(retarget.palmLength / HAND).addInPlace(screen.scale(hold.lift));
''')])
sub('character-activities.ts',[('''    if (activity === "phone" && model) gripFlat(rig, phoneHoldOf(rig), w * share);
''','''    const phone = activity === "phone" && model ? phoneHoldOf(rig) : null;
    if (phone) gripFlat(rig, phone, w * share);
''')])
sub('character-rig.ts',[('''its fingers' bends, index to little (null: the finger keeps its own), and the thumb's movement kept from .. to: its root's, its own. */''','''its fingers' bends, index to little, and the most the thumb's root bends. */'''),
('  readonly fingers: readonly (number | null)[];\n  readonly thumb: readonly [root: readonly [number, number], thumb: readonly [number, number]];','  readonly fingers: readonly number[];\n  readonly thumb: number;')])
sub('finger-pose.ts',[('''  const kept = flat.grip.thumb[at];
  const bend = kept ? Math.min(kept[1], Math.max(kept[0], to)) : flat.grip.fingers[at - 2] ?? to;
''','''  const bend = at === 0 ? Math.min(flat.grip.thumb, to) : (flat.grip.fingers[at - 2] ?? to);
''')])
