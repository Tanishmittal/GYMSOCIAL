import { useState } from 'react';

export function useSettingsPage() {
    const [isPrivate, setIsPrivate] = useState(false);
    const [likesEnabled, setLikesEnabled] = useState(true);
    const [followsEnabled, setFollowsEnabled] = useState(true);
    const [bookingsEnabled, setBookingsEnabled] = useState(true);

    return {
        isPrivate,
        setIsPrivate,
        likesEnabled,
        setLikesEnabled,
        followsEnabled,
        setFollowsEnabled,
        bookingsEnabled,
        setBookingsEnabled,
    };
}
