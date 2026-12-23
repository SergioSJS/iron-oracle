import type { IconType } from 'react-icons';
import {
  GiCampfire, GiAnvilImpact, GiBroadsword, GiCastle, GiCompass, GiCrossedSwords, GiCrownedSkull, GiCultist, GiDna2, GiEyeTarget, GiFlyingFlag, GiGalaxy, GiHastyGrave,
  GiHood, GiIsland, GiLightningStorm, GiMinefield, GiMountainCave, GiMountains, GiOrbital, GiQuillInk, GiRelicBlade, GiRocket, GiScrollUnfurled, GiSpaceSuit,
  GiSpaceship, GiSparkSpirit, GiSpikedDragonHead, GiStarSwirl, GiTalk, GiTombstone, GiTreasureMap, GiVillage, GiWolfTrap,
} from 'react-icons/gi';

const ICONS: Record<string, IconType> = {
  'recipe:is-spark': GiCampfire, 'recipe:sf-spark': GiCampfire,
  'recipe:is-action-theme': GiSparkSpirit, 'recipe:is-character': GiHood, 'recipe:is-place': GiMountains, 'recipe:is-coast': GiIsland, 'recipe:is-settlement': GiVillage,
  'recipe:dv-site': GiMountainCave, 'recipe:dv-feature': GiEyeTarget, 'recipe:dv-monstrosity': GiSpikedDragonHead, 'recipe:dv-trap': GiWolfTrap,
  'recipe:dv-combat': GiCrossedSwords, 'recipe:dv-character': GiTalk, 'recipe:dv-threat': GiCrownedSkull,
  'recipe:sf-action-theme': GiSparkSpirit, 'recipe:sf-descriptor-focus': GiEyeTarget, 'recipe:sf-character': GiSpaceSuit, 'recipe:sf-planet': GiOrbital,
  'recipe:sf-settlement': GiCastle, 'recipe:sf-starship': GiRocket, 'recipe:sf-derelict': GiHastyGrave, 'recipe:sf-vault': GiRelicBlade, 'recipe:sf-creature': GiDna2,
  'recipe:sf-faction': GiFlyingFlag, 'recipe:sf-location-theme': GiLightningStorm, 'recipe:sf-sector': GiTreasureMap, 'recipe:sf-sighting': GiGalaxy,
  action_and_theme: GiSparkSpirit, character: GiHood, characters: GiSpaceSuit, moves: GiBroadsword, name: GiQuillInk, place: GiMountains, settlement: GiVillage,
  settlements: GiCastle, turning_point: GiAnvilImpact, combat_event: GiCrossedSwords, feature: GiEyeTarget, monstrosity: GiSpikedDragonHead, site_name: GiTombstone,
  site_nature: GiMountainCave, threat: GiCrownedSkull, trap: GiMinefield, campaign_launch: GiCompass, core: GiStarSwirl, creatures: GiDna2, derelicts: GiHastyGrave,
  factions: GiCultist, location_themes: GiLightningStorm, misc: GiScrollUnfurled, planets: GiOrbital, space: GiGalaxy, starships: GiSpaceship, vaults: GiRelicBlade,
};

export function OracleIcon({ id }: { id: string }) {
  const key = id.startsWith('recipe:') ? id : (id.split('/oracles/')[1]?.split('/')[0] ?? '');
  const Icon = ICONS[key] ?? GiScrollUnfurled;
  return <Icon aria-hidden className="oracle-icon" />;
}
