import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChestDrawer,
  CraftDrawer,
  InventoryDrawer,
  MissionsDrawer,
  PauseDrawer,
  SettingsDrawer,
  UpgradeDrawer,
  VillageDrawer,
} from './components/playable/Drawers.tsx';
import { HudOverlay } from './components/playable/HudOverlay.tsx';
import { RotateGuard } from './components/playable/RotateGuard.tsx';
import { EndScreen, TitleScreen } from './components/playable/TitleAndEnd.tsx';
import { IslaCuervoGame } from './playable/engine.ts';
import type { MapId } from './playable/maps.ts';
import type { GameSettings } from './playable/settings.ts';
import type { EquippedTool, GameSnapshot, UpgradeTrackId, VillagerRole } from './playable/types.ts';

type DrawerTab = 'none' | 'inventory' | 'craft' | 'upgrade' | 'missions' | 'village' | 'chest' | 'settings';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvas3dRef = useRef<HTMLCanvasElement | null>(null);
  const gameRef = useRef<IslaCuervoGame | null>(null);
  const [snap, setSnap] = useState<GameSnapshot | null>(null);
  const [drawer, setDrawer] = useState<DrawerTab>('none');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new IslaCuervoGame(
      canvas,
      (nextSnap) => {
        setSnap(nextSnap);
      },
      canvas3dRef.current,
    );
    gameRef.current = engine;
    return () => {
      engine.dispose();
      gameRef.current = null;
    };
  }, []);

  // Automatically open chest drawer when interacting with a chest in the world
  useEffect(() => {
    if (snap?.openChestId && snap.status === 'playing') {
      setDrawer('chest');
    }
  }, [snap?.openChestId, snap?.status]);

  // Configurable keyboard shortcuts for drawers
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!snap || (snap.status !== 'playing' && snap.status !== 'paused')) return;
      if (drawer === 'settings') return; // Allow SettingsDrawer to capture keys cleanly!
      const kb = snap.settings.keyBindings;
      const toggle = (tab: DrawerTab) => {
        setDrawer((cur) => {
          const next = cur === tab ? 'none' : tab;
          if (cur === 'chest' && next !== 'chest') gameRef.current?.closeChest();
          if (next !== 'none' && snap.status === 'paused') gameRef.current?.setPaused(false);
          return next;
        });
      };

      if (e.code === kb.inventory || e.code === 'Tab') {
        e.preventDefault();
        toggle('inventory');
      } else if (e.code === kb.craft) {
        toggle('craft');
      } else if (e.code === kb.upgrade) {
        toggle('upgrade');
      } else if (e.code === kb.missions) {
        toggle('missions');
      } else if (e.code === kb.village) {
        toggle('village');
      } else if (e.code === 'Escape' && drawer !== 'none') {
        if (drawer === 'chest') gameRef.current?.closeChest();
        setDrawer('none');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [snap, drawer]);

  useEffect(() => {
    gameRef.current?.setModalOpen(drawer !== 'none');
  }, [drawer]);

  const tryLockLandscape = useCallback(() => {
    try {
      const ori = screen.orientation as ScreenOrientation & {
        lock?: (type: string) => Promise<void>;
      };
      if (ori && typeof ori.lock === 'function') {
        void ori.lock('landscape').catch(() => {});
      }
    } catch {
      // ignore unsupported browsers
    }
  }, []);

  const closeDrawer = useCallback(() => {
    gameRef.current?.playUiClick();
    if (drawer === 'chest') gameRef.current?.closeChest();
    setDrawer('none');
  }, [drawer]);

  const handleStartNew = useCallback((mapId?: MapId) => {
    tryLockLandscape();
    setDrawer('none');
    gameRef.current?.startNewGame(mapId);
  }, [tryLockLandscape]);

  const handleContinue = useCallback((slotId?: string) => {
    tryLockLandscape();
    setDrawer('none');
    gameRef.current?.continueGame(slotId);
  }, [tryLockLandscape]);

  const handleDeleteSave = useCallback((slotId: string) => {
    gameRef.current?.deleteSaveSlotById(slotId);
  }, []);

  const handleReturnToTitle = useCallback(() => {
    setDrawer('none');
    gameRef.current?.returnToTitle();
  }, []);

  const handleCycleCamera = useCallback(() => {
    gameRef.current?.cycleCameraMode();
  }, []);

  const handleRespawn = useCallback(() => {
    setDrawer('none');
    gameRef.current?.respawn();
  }, []);

  const handleMoveVector = useCallback((dx: number, dy: number) => {
    gameRef.current?.setMoveVector(dx, dy);
  }, []);

  const handleSprint = useCallback((active: boolean) => {
    gameRef.current?.setSprint(active);
  }, []);

  const handleDash = useCallback(() => {
    gameRef.current?.triggerDash();
  }, []);

  const handleAction = useCallback(() => {
    gameRef.current?.triggerAction();
  }, []);

  const handleEquip = useCallback((tool: EquippedTool) => {
    gameRef.current?.equipTool(tool);
  }, []);

  const handleQuickUse = useCallback(() => {
    gameRef.current?.quickUseFoodOrMed();
  }, []);

  const handleSleep = useCallback(() => {
    setDrawer('none');
    gameRef.current?.sleep();
  }, []);

  const handleDismantle = useCallback(() => {
    gameRef.current?.dismantleNearestStructure();
  }, []);

  const handleStandUp = useCallback(() => {
    gameRef.current?.standUp();
  }, []);

  const handleUseItem = useCallback((id: string) => {
    gameRef.current?.useItem(id);
  }, []);

  const handleDropItem = useCallback((id: string) => {
    gameRef.current?.dropItem(id);
  }, []);

  const handleCraft = useCallback((recipeId: string) => {
    gameRef.current?.craftRecipe(recipeId);
  }, []);

  const handleUpgrade = useCallback((track: UpgradeTrackId) => {
    gameRef.current?.upgradeGear(track);
  }, []);

  const handleClaimMission = useCallback((id: string) => {
    gameRef.current?.claimMission(id);
  }, []);

  const handleDeposit = useCallback((itemId: string, qty: number) => {
    gameRef.current?.depositToChest(itemId, qty);
  }, []);

  const handleWithdraw = useCallback((itemId: string, qty: number) => {
    gameRef.current?.withdrawFromChest(itemId, qty);
  }, []);

  const handleRecruit = useCallback(() => {
    gameRef.current?.recruitVillager();
  }, []);

  const handleSetRole = useCallback((villagerId: string, role: VillagerRole) => {
    gameRef.current?.setVillagerRole(villagerId, role);
  }, []);

  const handleSettingsChange = useCallback((next: GameSettings) => {
    gameRef.current?.applySettings(next);
  }, []);

  const handleTestSound = useCallback(() => {
    gameRef.current?.playTestSound();
  }, []);

  const handleToggleAudio = useCallback(() => {
    gameRef.current?.toggleAudio();
  }, []);

  const handlePause = useCallback(() => {
    gameRef.current?.playUiClick();
    if (drawer === 'chest') gameRef.current?.closeChest();
    setDrawer('none');
    gameRef.current?.setPaused(true);
  }, [drawer]);

  const handleResume = useCallback(() => {
    gameRef.current?.playUiClick();
    gameRef.current?.setPaused(false);
  }, []);

  const openFromPause = (tab: DrawerTab) => {
    gameRef.current?.playUiClick();
    if (snap?.status === 'paused') gameRef.current?.setPaused(false);
    setDrawer(tab);
  };

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#0e1211] select-none">
      {/* Isolated real-time 2D & 3D character-perspective canvases */}
      <div className="absolute inset-0">
        <canvas
          ref={canvasRef}
          className={`block h-full w-full cursor-crosshair ${
            snap && snap.settings.cameraMode !== 'overhead' ? 'hidden' : ''
          }`}
          style={{ touchAction: 'none' }}
        />
        <canvas
          ref={canvas3dRef}
          className={`block h-full w-full cursor-crosshair ${
            !snap || snap.settings.cameraMode === 'overhead' ? 'hidden' : ''
          }`}
          style={{ touchAction: 'none' }}
        />
      </div>

      {/* Title Screen */}
      {snap?.status === 'title' && drawer !== 'settings' && (
        <TitleScreen
          hasSave={snap.hasSave}
          savedDay={snap.savedDay}
          savedSlots={snap.savedSlots}
          activeMapId={snap.mapId}
          onStartNew={handleStartNew}
          onContinue={handleContinue}
          onDeleteSave={handleDeleteSave}
          onOpenSettings={() => {
            gameRef.current?.playUiClick();
            setDrawer('settings');
          }}
        />
      )}

      {/* Active HUD */}
      {snap && (snap.status === 'playing' || snap.status === 'paused') && (
        <HudOverlay
          snap={snap}
          onMoveVector={handleMoveVector}
          onSprint={handleSprint}
          onDash={handleDash}
          onAction={handleAction}
          onEquip={handleEquip}
          onQuickUse={handleQuickUse}
          onSleep={handleSleep}
          onOpenInventory={() => {
            gameRef.current?.playUiClick();
            setDrawer((d) => (d === 'inventory' ? 'none' : 'inventory'));
          }}
          onOpenCraft={() => {
            gameRef.current?.playUiClick();
            setDrawer((d) => (d === 'craft' ? 'none' : 'craft'));
          }}
          onOpenUpgrade={() => {
            gameRef.current?.playUiClick();
            setDrawer((d) => (d === 'upgrade' ? 'none' : 'upgrade'));
          }}
          onOpenMissions={() => {
            gameRef.current?.playUiClick();
            setDrawer((d) => (d === 'missions' ? 'none' : 'missions'));
          }}
          onOpenVillage={() => {
            gameRef.current?.playUiClick();
            setDrawer((d) => (d === 'village' ? 'none' : 'village'));
          }}
          onOpenSettings={() => {
            gameRef.current?.playUiClick();
            setDrawer((d) => (d === 'settings' ? 'none' : 'settings'));
          }}
          onToggleAudio={handleToggleAudio}
          onPause={handlePause}
          onDismantle={handleDismantle}
          onStandUp={handleStandUp}
          onCycleCamera={handleCycleCamera}
        />
      )}

      {/* Drawers */}
      {snap && snap.status === 'playing' && drawer === 'inventory' && (
        <InventoryDrawer
          snap={snap}
          onClose={closeDrawer}
          onUse={handleUseItem}
          onDrop={handleDropItem}
          onOpenUpgrade={() => setDrawer('upgrade')}
        />
      )}

      {snap && snap.status === 'playing' && drawer === 'craft' && (
        <CraftDrawer snap={snap} onClose={closeDrawer} onCraft={handleCraft} />
      )}

      {snap && snap.status === 'playing' && drawer === 'upgrade' && (
        <UpgradeDrawer snap={snap} onClose={closeDrawer} onUpgrade={handleUpgrade} />
      )}

      {snap && snap.status === 'playing' && drawer === 'missions' && (
        <MissionsDrawer snap={snap} onClose={closeDrawer} onClaim={handleClaimMission} />
      )}

      {snap && snap.status === 'playing' && drawer === 'village' && (
        <VillageDrawer
          snap={snap}
          onClose={closeDrawer}
          onRecruit={handleRecruit}
          onSetRole={handleSetRole}
          onOpenCraft={() => setDrawer('craft')}
        />
      )}

      {snap && snap.status === 'playing' && drawer === 'chest' && snap.openChestId && (
        <ChestDrawer
          snap={snap}
          onClose={closeDrawer}
          onDeposit={handleDeposit}
          onWithdraw={handleWithdraw}
        />
      )}

      {snap && drawer === 'settings' && (
        <SettingsDrawer
          settings={snap.settings}
          fps={snap.status === 'playing' ? snap.fps : undefined}
          onChange={handleSettingsChange}
          onTestSound={handleTestSound}
          onClose={closeDrawer}
        />
      )}

      {snap?.status === 'paused' && drawer === 'none' && (
        <PauseDrawer
          snap={snap}
          audioOn={snap.audioOn}
          onResume={handleResume}
          onToggleAudio={handleToggleAudio}
          onOpenSettings={() => openFromPause('settings')}
          onOpenUpgrade={() => openFromPause('upgrade')}
          onOpenMissions={() => openFromPause('missions')}
          onOpenVillage={() => openFromPause('village')}
          onRestart={() => handleStartNew(snap.mapId)}
          onReturnToTitle={handleReturnToTitle}
        />
      )}

      {/* Death / Victory Modal */}
      {snap && (snap.status === 'dead' || snap.status === 'escaped') && (
        <EndScreen snap={snap} onRespawn={handleRespawn} onRestart={() => handleStartNew(snap.mapId)} />
      )}

      {/* Portrait mobile rotation prompt */}
      <RotateGuard />
    </div>
  );
}
