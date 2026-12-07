import { PeopleTab } from '@/widgets/gym-profile/people-tab';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

export function CommunityTab(props: ComponentProps<typeof PeopleTab>) {
    return (
        <View style={styles.container}>
            <PeopleTab {...props} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingBottom: 32,
    },
});
