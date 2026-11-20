import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { t, useLayout } from '../lib/i18n';
import { colors, T } from './ui';

/**
 * Above every tab: whose page this is. A parent with several children picks
 * one here; a student sees their name and class.
 */
const ChildBar: React.FC = () => {
  const { children, child, setChildId, user } = useAuth();
  const { row } = useLayout();
  if (!child) return null;
  const many = user?.role === 'PARENT' && children.length > 1;
  return (
    <View style={{ backgroundColor: colors.card, borderBottomWidth: 1, borderColor: colors.line, paddingVertical: 10 }}>
      {many ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: row, gap: 8, paddingHorizontal: 16 }}>
          {children.map((c) => {
            const on = c.id === child.id;
            return (
              <Pressable
                key={c.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onPress={() => setChildId(c.id)}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 999,
                  backgroundColor: on ? colors.primary : colors.primarySoft,
                }}
              >
                <Text style={{ color: on ? '#fff' : colors.primary, fontWeight: '700' }}>
                  {c.name} {c.class ? `· ${c.class.name}` : ''}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <View style={{ paddingHorizontal: 16 }}>
          <T bold>{child.name}</T>
          <T size={13} muted>
            {child.class ? t('Class {name}', { name: child.class.name }) : t('Not in a class yet')} · {child.school.name}
          </T>
        </View>
      )}
    </View>
  );
};

export default ChildBar;
