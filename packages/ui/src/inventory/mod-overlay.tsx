import { type Equipment, type InventoryState, MOD_CATALOG, type ModSlot, WEAPON_CATALOG, findItem, freeCells, isModId, isPlaced, isWeaponId } from "@seki/core";
import { useT, useText } from "../i18n/use-t";
import { useBackKey } from "../menus/use-back-key";
import { itemName, modSlotLabel } from "./item-text";

/**
 * Mods of one weapon (plan §7): its mod slots with what is mounted, and the matching mods
 * from the bag. A tap on a mod mounts it (a mod already in that slot goes back to the bag);
 * taking one off needs a free cell. B closes it (ADR-0107 stage 3).
 */
export const ModOverlay = ({
  weaponUid,
  inventory,
  equipment,
  onInstall,
  onRemove,
  onClose,
}: {
  weaponUid: string;
  inventory: InventoryState;
  equipment: Equipment;
  onInstall: (modUid: string) => void;
  onRemove: (slot: ModSlot) => void;
  onClose: () => void;
}) => {
  const t = useT();
  const tx = useText();
  const weapon = findItem(inventory, weaponUid);
  const drawn = weapon !== undefined && isWeaponId(weapon.def);
  useBackKey(onClose, drawn);
  if (!drawn) return null;
  const slots = WEAPON_CATALOG[weapon.def].modSlots as readonly ModSlot[];
  const loose = inventory.items.filter((i) => isModId(i.def) && !isPlaced(inventory, equipment, i.uid));
  const roomy = freeCells(inventory, equipment) > 0;
  return (
    <div className="inv__sheet inv__mods" role="dialog" aria-label={t("inventory.mods.label", { name: itemName(tx, weapon.def) })} data-testid="mod-overlay" data-pad-nav>
      <header className="inv__mods-head">
        <h3 className="inv__detail-name">{t("inventory.mods.title", { name: itemName(tx, weapon.def) })}</h3>
        <button type="button" className="inv__action" onClick={onClose}>
          {t("inventory.mods.done")}
        </button>
      </header>
      <ul className="inv__mod-slots">
        {slots.map((slot) => {
          const mountedUid = weapon.mods?.[slot];
          const mounted = mountedUid ? findItem(inventory, mountedUid) : undefined;
          const fitting = loose.filter((m) => isModId(m.def) && MOD_CATALOG[m.def].slot === slot);
          return (
            <li key={slot} className="inv__mod-slot" data-testid={`mod-slot-${slot}`}>
              <div className="inv__mod-label">{modSlotLabel(t, slot)}</div>
              <div className="inv__mod-now">{mounted ? itemName(tx, mounted.def) : t("inventory.empty")}</div>
              {mounted && (
                <button type="button" className="inv__action" disabled={!roomy} title={roomy ? undefined : t("inventory.blocked.bagFull")} onClick={() => onRemove(slot)}>
                  {t("inventory.action.unequip")}
                </button>
              )}
              {fitting.map((m) => (
                <button key={m.uid} type="button" className="inv__action inv__action--equip" onClick={() => onInstall(m.uid)}>
                  {t("inventory.mods.mount", { name: itemName(tx, m.def) })}
                </button>
              ))}
              {!mounted && fitting.length === 0 && <span className="inv__hint">{t("inventory.mods.none")}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
