import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_INSTANCE_DIR =
  'D:\\.sklauncher\\instances\\cobbleverse-pokemon-adventure-cobblemon';

const RARITY_RANK = {
  'ultra-rare': 4,
  rare: 3,
  uncommon: 2,
  common: 1
};

function findMatchingArchive(dir, prefix) {
  if (!fs.existsSync(dir)) return null;
  const files = fs.readdirSync(dir);
  const match = files.find(
    (f) => f.toLowerCase().startsWith(prefix.toLowerCase()) && (f.endsWith('.jar') || f.endsWith('.zip'))
  );
  return match ? path.join(dir, match) : null;
}

function extractArchiveDataReadOnly(archivePath, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  const psScript = `
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenRead($env:SRC_ARCHIVE)
try {
  foreach ($entry in $zip.Entries) {
    if ($entry.FullName -match '(^|/)data/[^/]+/(spawn_pool_world|species|jobs|loot_table|raid)/.*\\.json$') {
      $rel = $entry.FullName -replace '/', '\\'
      $outPath = Join-Path $env:DEST_DIR $rel
      $parent = Split-Path $outPath -Parent
      if (-not (Test-Path $parent)) { New-Item -ItemType Directory -Force -Path $parent | Out-Null }
      $inStream = $entry.Open()
      $outStream = [System.IO.File]::Create($outPath)
      try { $inStream.CopyTo($outStream) } finally { $outStream.Dispose(); $inStream.Dispose() }
    }
  }
} finally {
  $zip.Dispose()
}
`;
  execFileSync('powershell.exe', ['-NoProfile', '-Command', psScript], {
    env: { ...process.env, SRC_ARCHIVE: archivePath, DEST_DIR: destDir },
    stdio: 'inherit'
  });
}

function walkJsonFiles(dir, predicate) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkJsonFiles(full, predicate));
    } else if (entry.isFile() && entry.name.endsWith('.json') && predicate(full)) {
      results.push(full);
    }
  }
  return results;
}

function compileSpawnFile(filePath, compiledSpawns) {
  const fileName = path.basename(filePath);
  if (fileName === '0000_empty.json') return;

  const match = fileName.match(/^(\d{4})_(.+)\.json$/);
  if (!match) return;

  const pokemonId = parseInt(match[1], 10);
  const pokemonName = match[2];

  try {
    const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

    if (!data.enabled || !Array.isArray(data.spawns) || data.spawns.length === 0) {
      delete compiledSpawns[pokemonId];
      return;
    }

    let highestBucket = 'common';
    let maxRank = 0;
    let minLevel = 999;
    let maxLevel = 0;
    const positions = new Set();
    const biomes = new Set();
    const anticonditions = new Set();
    const timeRanges = new Set();
    let canRain = false;
    let needsThunder = false;
    const nearbyBlocks = new Set();
    const structures = new Set();

    for (const s of data.spawns) {
      const bucket = (s.bucket || 'common').toLowerCase();
      const rank = RARITY_RANK[bucket] || 1;
      if (rank > maxRank) {
        maxRank = rank;
        highestBucket = bucket;
      }

      if (s.level) {
        const parts = String(s.level).split('-').map(Number);
        if (parts[0] && parts[0] < minLevel) minLevel = parts[0];
        if (parts[1] && parts[1] > maxLevel) maxLevel = parts[1];
        if (parts.length === 1 && parts[0] > maxLevel) maxLevel = parts[0];
      }

      if (s.spawnablePositionType) {
        positions.add(s.spawnablePositionType);
      }

      if (Array.isArray(s.condition?.biomes)) {
        s.condition.biomes.forEach((b) => biomes.add(b));
      }

      if (Array.isArray(s.anticondition?.biomes)) {
        s.anticondition.biomes.forEach((b) => anticonditions.add(b));
      }

      if (s.condition?.timeRange) {
        timeRanges.add(s.condition.timeRange);
      }

      if (s.condition?.isRaining === true) canRain = true;
      if (s.condition?.isThundering === true) needsThunder = true;

      if (Array.isArray(s.condition?.neededNearbyBlocks)) {
        s.condition.neededNearbyBlocks.forEach((blk) => nearbyBlocks.add(blk));
      }

      if (Array.isArray(s.condition?.structures)) {
        s.condition.structures.forEach((st) => structures.add(st));
      }
    }

    const levelRange = minLevel <= maxLevel && minLevel !== 999 ? `${minLevel}-${maxLevel}` : '';

    compiledSpawns[pokemonId] = {
      id: pokemonId,
      name: pokemonName,
      bucket: highestBucket,
      level: levelRange,
      positions: Array.from(positions),
      biomes: Array.from(biomes),
      anticonditions: Array.from(anticonditions),
      timeRanges: Array.from(timeRanges),
      conditions: {
        requiresRain: canRain,
        requiresThunder: needsThunder,
        structures: Array.from(structures),
        nearbyBlocks: Array.from(nearbyBlocks)
      }
    };
  } catch (err) {
    console.warn(`Aviso ao ler spawn ${fileName}:`, err.message);
  }
}

function compileSpeciesFile(filePath, dropsMap, speciesTraitsMap) {
  try {
    const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    if (!data || !data.nationalPokedexNumber) return;

    const id = data.nationalPokedexNumber;
    const name = data.name;

    const types = [data.primaryType, data.secondaryType]
      .filter(Boolean)
      .map((t) => String(t).toLowerCase());

    const abilities = Array.isArray(data.abilities)
      ? data.abilities.map((a) => String(a).replace(/^h:/i, '').toLowerCase())
      : [];

    const moves = Array.isArray(data.moves)
      ? data.moves.map((m) => String(m).replace(/^[^:]+:/, '').toLowerCase())
      : [];

    speciesTraitsMap[id] = {
      id,
      name,
      slug: String(name || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ''),
      types,
      abilities: Array.from(new Set(abilities)),
      moves: Array.from(new Set(moves))
    };

    const drops = data.drops;

    if (drops && Array.isArray(drops.entries) && drops.entries.length > 0) {
      const entry = {
        id,
        name,
        primaryType: data.primaryType || 'normal',
        ...(data.secondaryType ? { secondaryType: data.secondaryType } : {}),
        amount: drops.amount || drops.entries.length,
        entries: drops.entries.map((e) => ({
          item: e.item,
          quantityRange: e.quantityRange || '1',
          percentage: e.percentage ?? 100
        }))
      };
      dropsMap[id] = entry;
    } else if (drops && Array.isArray(drops.entries) && drops.entries.length === 0) {
      delete dropsMap[id];
    }
  } catch (err) {
    console.warn(`Aviso ao ler species ${path.basename(filePath)}:`, err.message);
  }
}

function parseLootTableEntries(lootTableJson, lootTablesById, depth = 0) {
  if (!lootTableJson || !Array.isArray(lootTableJson.pools) || depth > 3) return [];
  const items = [];
  for (const pool of lootTableJson.pools) {
    let chance = 1;
    if (Array.isArray(pool.conditions)) {
      for (const cond of pool.conditions) {
        if (cond.condition === 'minecraft:random_chance' && typeof cond.chance === 'number') {
          chance *= cond.chance;
        }
      }
    }
    if (!Array.isArray(pool.entries)) continue;
    for (const entry of pool.entries) {
      if (entry.type === 'minecraft:item' && entry.name) {
        if (entry.name === 'minecraft:air') continue;
        let count = '1';
        if (Array.isArray(entry.functions)) {
          const countFn = entry.functions.find((fn) => fn.function === 'set_count' || fn.function === 'minecraft:set_count');
          if (countFn?.count !== undefined) {
            if (typeof countFn.count === 'number') {
              count = String(Math.round(countFn.count));
            } else if (
              typeof countFn.count === 'object' &&
              countFn.count.min !== undefined &&
              countFn.count.max !== undefined
            ) {
              count = `${Math.round(countFn.count.min)}-${Math.round(countFn.count.max)}`;
            }
          }
        }
        items.push({
          item: entry.name,
          count,
          chance: Math.round(chance * 1000) / 10
        });
      } else if (entry.type === 'minecraft:loot_table' && entry.value && lootTablesById[entry.value]) {
        items.push(...parseLootTableEntries(lootTablesById[entry.value], lootTablesById, depth + 1));
      }
    }
  }
  return items;
}

function compileCobbleworkers(jobsRaw, lootTablesById, speciesTraitsMap, configData) {
  const jobs = [];
  const pokemonJobs = {};

  for (const rawJob of jobsRaw) {
    if (rawJob.id === 'cobbleworkers:healer') continue;
    const shortId = String(rawJob.id || '').replace(/^cobbleworkers:/, '');
    const req = rawJob.requirements || {};
    const comps = Array.isArray(rawJob.components) ? rawJob.components : [];

    const navComp = comps.find((c) => c.type === 'cobbleworkers:navigation');
    const lootComp = comps.find((c) => c.type === 'cobbleworkers:loot_generation');

    const lootTableIds = Array.isArray(lootComp?.loot_tables) ? lootComp.loot_tables : [];
    const lootItemsMap = new Map();
    for (const ltId of lootTableIds) {
      const ltJson = lootTablesById[ltId];
      if (!ltJson) continue;
      for (const li of parseLootTableEntries(ltJson, lootTablesById)) {
        if (!lootItemsMap.has(li.item)) {
          lootItemsMap.set(li.item, li);
        }
      }
    }

    const jobObj = {
      id: shortId,
      fullId: rawJob.id,
      cooldown: rawJob.cooldown ?? 0,
      requirements: {
        types: (req.types || []).map((t) => String(t).toLowerCase()),
        abilities: (req.abilities || []).map((a) => String(a).toLowerCase()),
        moves: (req.moves || []).map((m) => String(m).toLowerCase()),
        species: (req.species || []).map((s) => String(s).toLowerCase()),
        conditions: req.conditions || []
      },
      targetBlock: navComp?.target?.block || null,
      lootContext: lootComp?.context || null,
      lootTables: lootTableIds,
      lootItems: Array.from(lootItemsMap.values()),
      pokemonIds: []
    };

    // Match all species against this job's requirements
    for (const sp of Object.values(speciesTraitsMap)) {
      const reasons = [];
      const r = jobObj.requirements;

      if (r.types.length > 0) {
        const matchedType = r.types.find((t) => sp.types.includes(t));
        if (!matchedType) continue;
        reasons.push(`Tipo: ${matchedType}`);
      }
      if (r.abilities.length > 0) {
        const matchedAbility = r.abilities.find((a) => sp.abilities.includes(a));
        if (!matchedAbility) continue;
        reasons.push(`Habilidade: ${matchedAbility}`);
      }
      if (r.moves.length > 0) {
        const matchedMove = r.moves.find((m) => sp.moves.includes(m));
        if (!matchedMove) continue;
        reasons.push(`Golpe: ${matchedMove}`);
      }
      if (r.species.length > 0) {
        const matchedSpecies = r.species.find((s) => sp.slug === s);
        if (!matchedSpecies) continue;
        reasons.push(`Espécie: ${sp.name}`);
      }

      if (reasons.length > 0) {
        jobObj.pokemonIds.push(sp.id);
        if (!pokemonJobs[sp.id]) pokemonJobs[sp.id] = [];
        pokemonJobs[sp.id].push({ jobId: shortId, reasons });
      }
    }

    jobs.push(jobObj);
  }

  const pokemonNames = {};
  for (const sp of Object.values(speciesTraitsMap)) {
    pokemonNames[sp.id] = sp.name;
  }

  return {
    config: configData || {},
    jobs,
    pokemonJobs,
    pokemonNames
  };
}

function parseJson5(raw) {
  const withoutComments = raw
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/,\s*([}\]])/g, '$1');
  return JSON.parse(withoutComments);
}

function compileRaids(instanceDir, raidBossesByKey, lootTablesById, speciesTraitsMap) {
  const tierOrder = [
    { key: 'TIER_ONE', file: 'tier_one.json5', label: 'Tier 1', lootId: 'cobblemonraiddens:raid/tier/tier_one' },
    { key: 'TIER_TWO', file: 'tier_two.json5', label: 'Tier 2', lootId: 'cobblemonraiddens:raid/tier/tier_two' },
    { key: 'TIER_THREE', file: 'tier_three.json5', label: 'Tier 3', lootId: 'cobblemonraiddens:raid/tier/tier_three' },
    { key: 'TIER_FOUR', file: 'tier_four.json5', label: 'Tier 4', lootId: 'cobblemonraiddens:raid/tier/tier_four' },
    { key: 'TIER_FIVE', file: 'tier_five.json5', label: 'Tier 5', lootId: 'cobblemonraiddens:raid/tier/tier_five' },
    { key: 'TIER_SIX', file: 'tier_six.json5', label: 'Tier 6', lootId: 'cobblemonraiddens:raid/tier/tier_six' },
    { key: 'TIER_SEVEN', file: 'tier_seven.json5', label: 'Tier 7', lootId: 'cobblemonraiddens:raid/tier/tier_seven' }
  ];

  const raidConfigDir = path.join(instanceDir, 'config', 'cobblemonraiddens');
  const tiers = tierOrder.map((t) => {
    let cfg = {};
    const cfgPath = path.join(raidConfigDir, t.file);
    if (fs.existsSync(cfgPath)) {
      try {
        cfg = parseJson5(fs.readFileSync(cfgPath, 'utf-8'));
      } catch (err) {
        console.warn(`Aviso ao ler ${t.file}:`, err.message);
      }
    }

    const rawLoot = lootTablesById[t.lootId];
    const lootMap = new Map();
    if (rawLoot) {
      for (const li of parseLootTableEntries(rawLoot, lootTablesById)) {
        if (!lootMap.has(li.item)) lootMap.set(li.item, li);
      }
    }

    return {
      id: t.key,
      label: t.label,
      bossLevel: cfg.boss_level ?? 0,
      rewardLevel: cfg.reward_level ?? 0,
      ivs: cfg.ivs ?? 0,
      haRate: cfg.ha_rate ?? 0,
      healthMultiplier: cfg.health_multiplier ?? 1,
      multiplayerHealthMultiplier: cfg.multiplayer_health_multiplier ?? 1,
      maxPlayers: cfg.max_players ?? 4,
      currency: cfg.currency ?? 0,
      shinyRate: cfg.shiny_rate ?? -1,
      lootItems: Array.from(lootMap.values())
    };
  });

  const slugToId = new Map();
  for (const sp of Object.values(speciesTraitsMap)) {
    slugToId.set(sp.slug, sp.id);
  }

  const bosses = [];
  const pokemonRaids = {};

  for (const [bossKey, raw] of Object.entries(raidBossesByKey)) {
    const speciesName = String(raw?.pokemon?.species || bossKey.split('_')[0] || '').toLowerCase();
    const slug = speciesName.replace(/[^a-z0-9]+/g, '');
    const pokemonId = slugToId.get(slug) || null;

    const bossLootMap = new Map();
    if (raw.loot_table && lootTablesById[raw.loot_table]) {
      for (const li of parseLootTableEntries(lootTablesById[raw.loot_table], lootTablesById)) {
        if (!bossLootMap.has(li.item)) bossLootMap.set(li.item, li);
      }
    }

    const bossObj = {
      id: bossKey,
      species: speciesName,
      pokemonId,
      tier: raw.raid_tier || 'TIER_ONE',
      type: String(raw.raid_type || 'NORMAL').toLowerCase(),
      feature: raw.raid_feature || 'DEFAULT',
      weight: raw.weight ?? 1,
      moves: Array.isArray(raw?.pokemon?.moves) ? raw.pokemon.moves : [],
      lootTable: raw.loot_table || null,
      lootItems: Array.from(bossLootMap.values())
    };

    bosses.push(bossObj);
    if (pokemonId) {
      if (!pokemonRaids[pokemonId]) pokemonRaids[pokemonId] = [];
      pokemonRaids[pokemonId].push(bossObj);
    }
  }

  bosses.sort((a, b) => (a.pokemonId || 9999) - (b.pokemonId || 9999) || a.id.localeCompare(b.id));

  return { tiers, bosses, pokemonRaids };
}

function main() {
  const instanceDir = process.argv[2] || DEFAULT_INSTANCE_DIR;
  if (!fs.existsSync(instanceDir)) {
    throw new Error(`Diretório da instância não encontrado: ${instanceDir}`);
  }

  const modsDir = path.join(instanceDir, 'mods');
  const datapacksDir = path.join(instanceDir, 'datapacks');

  // Ordem de prioridade: base -> mods extras -> datapack principal do Cobbleverse
  const sources = [
    findMatchingArchive(modsDir, 'Cobblemon-fabric-'),
    findMatchingArchive(modsDir, 'mega_showdown-'),
    findMatchingArchive(modsDir, 'cobblemon-additions-'),
    findMatchingArchive(modsDir, 'zamega-'),
    findMatchingArchive(modsDir, 'cobbleworkers-'),
    findMatchingArchive(modsDir, 'cobblemonraiddens-'),
    findMatchingArchive(datapacksDir, 'COBBLEVERSE-DP-'),
    findMatchingArchive(datapacksDir, 'COBBLEVERSE-Loot-DP-')
  ].filter(Boolean);

  console.log('Fontes encontradas (em ordem de sobrescrita, somente leitura):');
  sources.forEach((s, i) => console.log(`  ${i + 1}. ${path.basename(s)}`));

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cobbleverse-compile-'));
  const compiledSpawns = {};
  const dropsMap = {};
  const speciesTraitsMap = {};
  const jobsById = {};
  const lootTablesById = {};
  const raidBossesByKey = {};

  try {
    for (let i = 0; i < sources.length; i++) {
      const archive = sources[i];
      const layerDir = path.join(tmpRoot, `layer_${i}`);
      console.log(`Extraindo (somente leitura) ${path.basename(archive)}...`);
      extractArchiveDataReadOnly(archive, layerDir);

      const spawnFiles = walkJsonFiles(layerDir, (p) =>
        p.replace(/\\/g, '/').includes('/spawn_pool_world/')
      );
      for (const f of spawnFiles) {
        compileSpawnFile(f, compiledSpawns);
      }

      const speciesFiles = walkJsonFiles(layerDir, (p) =>
        p.replace(/\\/g, '/').includes('/species/')
      );
      for (const f of speciesFiles) {
        compileSpeciesFile(f, dropsMap, speciesTraitsMap);
      }

      const jobFiles = walkJsonFiles(layerDir, (p) =>
        p.replace(/\\/g, '/').includes('/jobs/')
      );
      for (const f of jobFiles) {
        try {
          const j = JSON.parse(fs.readFileSync(f, 'utf-8'));
          if (j?.id) jobsById[j.id] = j;
        } catch {}
      }

      const lootFiles = walkJsonFiles(layerDir, (p) =>
        p.replace(/\\/g, '/').includes('/loot_table/')
      );
      for (const f of lootFiles) {
        try {
          const norm = f.replace(/\\/g, '/');
          const m = norm.match(/\/data\/([^/]+)\/loot_table\/(.+)\.json$/);
          if (m) {
            lootTablesById[`${m[1]}:${m[2]}`] = JSON.parse(fs.readFileSync(f, 'utf-8'));
          }
        } catch {}
      }

      const raidBossFiles = walkJsonFiles(layerDir, (p) =>
        p.replace(/\\/g, '/').includes('/raid/boss/')
      );
      for (const f of raidBossFiles) {
        try {
          const key = path.basename(f, '.json');
          const rb = JSON.parse(fs.readFileSync(f, 'utf-8'));
          if (rb && rb.raid_tier) {
            raidBossesByKey[key] = rb;
          }
        } catch {}
      }

      console.log(
        `  -> ${spawnFiles.length} spawns, ${speciesFiles.length} espécies, ${jobFiles.length} jobs, ${raidBossFiles.length} raid bosses.`
      );
    }

    let cobbleworkersConfig = {};
    const cwConfigPath = path.join(instanceDir, 'config', 'cobbleworkers', 'cobbleworkers.json');
    if (fs.existsSync(cwConfigPath)) {
      try {
        cobbleworkersConfig = JSON.parse(fs.readFileSync(cwConfigPath, 'utf-8'));
      } catch {}
    }

    let pastureLootConfig = {
      perHour: 20,
      maxFriendshipBonus: 1.0,
      blacklist: []
    };
    const plConfigPath = path.join(instanceDir, 'config', 'pastureloot.toml');
    if (fs.existsSync(plConfigPath)) {
      try {
        const toml = fs.readFileSync(plConfigPath, 'utf-8');
        const perHourMatch = toml.match(/per_hour\s*=\s*(\d+)/);
        const bonusMatch = toml.match(/max_bonus\s*=\s*([\d.]+)/);
        const itemsMatch = toml.match(/items\s*=\s*\[([\s\S]*?)\]/);
        if (perHourMatch) pastureLootConfig.perHour = Number(perHourMatch[1]);
        if (bonusMatch) pastureLootConfig.maxFriendshipBonus = Number(bonusMatch[1]);
        if (itemsMatch) {
          pastureLootConfig.blacklist = Array.from(itemsMatch[1].matchAll(/"([^"]+)"/g)).map(
            (m) => m[1]
          );
        }
      } catch {}
    }

    const cobbleworkersData = {
      ...compileCobbleworkers(
        Object.values(jobsById),
        lootTablesById,
        speciesTraitsMap,
        cobbleworkersConfig
      ),
      pastureLoot: pastureLootConfig
    };

    // Build reverse lookup: item -> list of pokemon that drop it
    const itemLootMap = {};
    for (const poke of Object.values(dropsMap)) {
      for (const entry of poke.entries) {
        if (!entry.item) continue;
        if (!itemLootMap[entry.item]) {
          itemLootMap[entry.item] = [];
        }
        itemLootMap[entry.item].push({
          pokemonId: poke.id,
          pokemonName: poke.name,
          primaryType: poke.primaryType,
          ...(poke.secondaryType ? { secondaryType: poke.secondaryType } : {}),
          quantityRange: entry.quantityRange,
          percentage: entry.percentage
        });
      }
    }

    const dataDir = path.resolve(__dirname, '../public/data');
    fs.mkdirSync(dataDir, { recursive: true });

    const raidsData = compileRaids(instanceDir, raidBossesByKey, lootTablesById, speciesTraitsMap);

    const spawnsOut = path.join(dataDir, 'cobblemon_spawns.json');
    const dropsOut = path.join(dataDir, 'cobblemon_drops.json');
    const lootOut = path.join(dataDir, 'cobblemon_item_loot.json');
    const workersOut = path.join(dataDir, 'cobbleworkers_data.json');
    const raidsOut = path.join(dataDir, 'cobbleverse_raids.json');

    fs.writeFileSync(spawnsOut, JSON.stringify(compiledSpawns, null, 2), 'utf-8');
    fs.writeFileSync(dropsOut, JSON.stringify(dropsMap), 'utf-8');
    fs.writeFileSync(lootOut, JSON.stringify(itemLootMap), 'utf-8');
    fs.writeFileSync(workersOut, JSON.stringify(cobbleworkersData), 'utf-8');
    fs.writeFileSync(raidsOut, JSON.stringify(raidsData), 'utf-8');

    console.log('\nCompilação Cobbleverse concluída!');
    console.log(`  Spawns salvos: ${Object.keys(compiledSpawns).length} espécies -> ${spawnsOut}`);
    console.log(`  Drops salvos:  ${Object.keys(dropsMap).length} espécies -> ${dropsOut}`);
    console.log(`  Itens salvos:  ${Object.keys(itemLootMap).length} itens -> ${lootOut}`);
    console.log(
      `  Cobbleworkers: ${cobbleworkersData.jobs.length} trabalhos, ${Object.keys(cobbleworkersData.pokemonJobs).length} Pokémon mapeados -> ${workersOut}`
    );
    console.log(
      `  Raids: ${raidsData.tiers.length} tiers, ${raidsData.bosses.length} bosses -> ${raidsOut}`
    );

    // Extract item icons for all referenced items from Cobblemon, Raids & Minecraft jars (read-only)
    const allItemIds = new Set(Object.keys(itemLootMap));
    for (const job of cobbleworkersData.jobs) {
      for (const li of job.lootItems) {
        allItemIds.add(li.item);
      }
    }
    for (const t of raidsData.tiers) {
      for (const li of t.lootItems) {
        allItemIds.add(li.item);
      }
    }
    for (const b of raidsData.bosses) {
      for (const li of b.lootItems) {
        allItemIds.add(li.item);
      }
    }

    const mcJar = 'D:\\.sklauncher\\versions\\1.21.1\\1.21.1.jar';
    const cobblemonJar = findMatchingArchive(modsDir, 'Cobblemon-fabric-');
    const raidJar = findMatchingArchive(modsDir, 'cobblemonraiddens-');
    const megaJar = findMatchingArchive(modsDir, 'mega_showdown-');
    const iconArchives = [cobblemonJar, raidJar, megaJar, fs.existsSync(mcJar) ? mcJar : null].filter(Boolean);
    const itemsOutDir = path.resolve(__dirname, '../public/items');
    fs.mkdirSync(itemsOutDir, { recursive: true });

    const itemListFile = path.join(tmpRoot, 'items.txt');
    fs.writeFileSync(itemListFile, Array.from(allItemIds).join('\n'), 'utf-8');

    const iconPs = `
Add-Type -AssemblyName System.IO.Compression.FileSystem
$wanted = Get-Content $env:ITEMS_FILE | Where-Object { $_ -ne '' }
$zips = @()
foreach ($p in ($env:ICON_ARCHIVES -split ';')) {
  if ($p -and (Test-Path $p)) { $zips += [System.IO.Compression.ZipFile]::OpenRead($p) }
}
$copied = 0
try {
  $entryIndex = @{}
  foreach ($z in $zips) {
    foreach ($e in $z.Entries) {
      if ($e.FullName -match '^assets/([^/]+)/textures/(item|block)/(.+)\\.png$') {
        if ($matches[3] -match '(^|/)(models|wearable)/') { continue }
        $ns = $matches[1]
        $kind = $matches[2]
        $leaf = [System.IO.Path]::GetFileNameWithoutExtension($e.FullName)
        $key = $ns + ':' + $leaf
        if (-not $entryIndex.ContainsKey($key) -or $kind -eq 'item') {
          $entryIndex[$key] = $e
        }
      }
    }
  }
  foreach ($itemId in $wanted) {
    $parts = $itemId -split ':', 2
    if ($parts.Length -ne 2) { continue }
    $ns = $parts[0]
    $name = $parts[1]
    $entry = $entryIndex[$itemId]
    if (-not $entry) { continue }
    $nsDir = Join-Path $env:ITEMS_OUT $ns
    if (-not (Test-Path $nsDir)) { New-Item -ItemType Directory -Force -Path $nsDir | Out-Null }
    $outPath = Join-Path $nsDir "$name.png"
    $inS = $entry.Open()
    $outS = [System.IO.File]::Create($outPath)
    try { $inS.CopyTo($outS) } finally { $outS.Dispose(); $inS.Dispose() }
    $copied++
  }
  Write-Host "  Ícones extraídos: $copied / $($wanted.Count)"
} finally {
  foreach ($z in $zips) { $z.Dispose() }
}
`;
    execFileSync('powershell.exe', ['-NoProfile', '-Command', iconPs], {
      env: {
        ...process.env,
        ITEMS_FILE: itemListFile,
        ICON_ARCHIVES: iconArchives.join(';'),
        ITEMS_OUT: itemsOutDir
      },
      stdio: 'inherit'
    });
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

main();
