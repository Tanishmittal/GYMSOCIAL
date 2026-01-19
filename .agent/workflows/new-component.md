---
description: Scaffolder for new UI components
---

1. Ask user for:
   - Component Name (e.g., `Card`)
   - Location (e.g., `ui`, `features/feed`)

2. Create the component file `src/components/[location]/[kebab-case-name].tsx`:
   ```tsx
   import React from 'react';
   import { StyleSheet, View } from 'react-native';
   import { ThemedText } from '@/components/ui/themed-text';
   import { useThemeColor } from '@/hooks/use-theme-color';

   interface [ComponentName]Props {
       // Add props here
   }

   export function [ComponentName]({ ...props }: [ComponentName]Props) {
       const backgroundColor = useThemeColor({}, 'card');
       
       return (
           <View style={[styles.container, { backgroundColor }]}>
               <ThemedText>New Component</ThemedText>
           </View>
       );
   }

   const styles = StyleSheet.create({
       container: {
           padding: 16,
           borderRadius: 12,
       },
   });
   ```

3. Export from the barrel file `src/components/[location]/index.ts`.
