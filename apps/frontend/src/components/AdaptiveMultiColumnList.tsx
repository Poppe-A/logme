import { Box, Grid, useMediaQuery, useTheme } from '@mui/material';
import { useEffect, useMemo, useRef, useState, type JSX } from 'react';

interface IAdaptiveMultiColumnList {
  items: JSX.Element[];
  height?: number;
  maxDesktopCols?: number;
  itemMinHeight?: number;
}
/**
 * Règle fonctionnelle :
 * - Mobile (xs/sm) : max 1 colonne (scroll si nécessaire)
 * - Desktop (md+) : 1 -> 2 -> 3 colonnes selon si le contenu dépasse la hauteur visible
 * - Si 3 colonnes débordent encore : scroll vertical
 *
 * Paramétrable :
 * - height           : hauteur visible (px) du conteneur scrollable
 * - maxDesktopCols   : plafond de colonnes sur desktop (3 par défaut)
 * - itemMinHeight    : hauteur min visuelle d’un item (cohérence d’estimation)
 */
export default function AdaptiveMultiColumnList({
  items,
  height = 500,
  maxDesktopCols = 3,
  itemMinHeight = 75,
}: IAdaptiveMultiColumnList) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm')); // xs/sm = mobile

  const containerRef = useRef<HTMLDivElement>(null);
  const firstItemRef = useRef<HTMLDivElement>(null);

  const [containerHeight, setContainerHeight] = useState(height);
  const [measuredItemHeight, setMeasuredItemHeight] = useState(itemMinHeight);

  // --- Observe dynamiquement la hauteur disponible du conteneur ---
  useEffect(() => {
    if (!containerRef.current) return;

    // Initial
    setContainerHeight(containerRef.current.clientHeight);

    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        // clientHeight approximé par contentBoxSize / borderBoxSize selon le navigateur
        const h =
          entry.contentBoxSize && entry.contentBoxSize[0]
            ? entry.contentBoxSize[0].blockSize
            : entry.contentRect.height;
        setContainerHeight(h);
      }
    });

    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // --- Observe la hauteur du 1er item pour améliorer l’estimation ---
  useEffect(() => {
    if (!firstItemRef.current) return;

    // Initial
    setMeasuredItemHeight(firstItemRef.current.clientHeight || itemMinHeight);

    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        const h =
          entry.borderBoxSize && entry.borderBoxSize[0]
            ? entry.borderBoxSize[0].blockSize
            : entry.contentRect.height;
        // on borne pour éviter des valeurs aberrantes
        setMeasuredItemHeight(Math.max(itemMinHeight, Math.round(h)));
      }
    });

    ro.observe(firstItemRef.current);
    return () => ro.disconnect();
  }, [items, itemMinHeight]);

  // --- Nombre de colonnes dérivé de l’overflow estimé (pas besoin d’un état) ---
  const columns = useMemo(() => {
    // Cas bord, et mobile : toujours 1 colonne
    if (!items || items.length === 0 || isMobile) {
      return 1;
    }

    // Estimation simple : totalHeight ≈ heightMoyenItem * count
    // (Si tes items varient beaucoup en hauteur, voir variantes en bas)
    const totalHeight = measuredItemHeight * items.length;

    // Desktop : 1 -> 2 -> 3 colonnes max
    if (totalHeight <= containerHeight) {
      return 1;
    }
    return totalHeight / 2 > containerHeight ? Math.min(3, maxDesktopCols) : 2;
  }, [isMobile, items, measuredItemHeight, containerHeight, maxDesktopCols]);

  return (
    <Box
      ref={containerRef}
      sx={{
        flex: 1, // prend tout l'espace restant dans ExercisesContainer
        display: 'flex',
        flexDirection: 'column',
        overflowY: 'auto', // scroll interne seulement
        minHeight: 0, // important pour que flex fonctionne correctement
        px: 2,
      }}
    >
      <Grid container spacing={2} sx={{ justifyContent: 'flex-start' }}>
        {items.map((item, index) => (
          <Grid
            key={index}
            // xs/sm : toujours 1 colonne
            // xs={12}
            // sm={12}
            // // md+ : dynamique (12, 6, 4) selon columns
            // md={12 / columns}
            size={{ xs: 12, sm: 12, md: 12 / columns }}
            sx={{ display: 'flex', alignItems: 'start' }}
          >
            {/* <Paper
              ref={index === 0 ? firstItemRef : undefined}
              sx={{
                p: 2,
                // Hauteur mini pour stabiliser un peu l’estimation
                minHeight: itemMinHeight,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <Typography variant="body2">{item}</Typography>
            </Paper> */}
            {item}
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
