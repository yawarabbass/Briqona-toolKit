import { Box, Stack, Typography, useTheme } from '@mui/material';

export default function Footer() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <Box
      component="footer"
      sx={{
        width: '100%',
        mt: 3,
        py: 2,
        px: { xs: 2, md: 4 },
        boxSizing: 'border-box',
        backgroundColor: isDark
          ? 'var(--briqona-dark)'
          : 'var(--briqona-light)',
        color: isDark ? 'var(--briqona-light)' : 'var(--briqona-dark)',
        borderTop: `1px solid ${
          isDark
            ? 'var(--briqona-neutral-dark)'
            : 'var(--briqona-neutral-light)'
        }`
      }}
    >
      <Stack alignItems="center" spacing={0.25}>
        <Typography
          variant="caption"
          sx={{ color: 'var(--briqona-amber)', fontWeight: 700 }}
        >
          BRIQONA
        </Typography>
        <Typography variant="caption">
          A Division of YAB IT HOUSE SMC PVT LTD
        </Typography>
      </Stack>
    </Box>
  );
}
