import { useThemeColor } from '@/hooks/use-theme-color';
import React, { useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

interface OTPInputProps {
    length?: number;
    onComplete: (code: string) => void;
}

export function OTPInput({ length = 6, onComplete }: OTPInputProps) {
    const [otp, setOtp] = useState<string[]>(new Array(length).fill(''));
    const inputs = useRef<(TextInput | null)[]>([]);

    const textColor = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');
    const cardBg = useThemeColor({}, 'card');

    const handleChange = (text: string, index: number) => {
        const newOtp = [...otp];
        newOtp[index] = text.slice(-1);
        setOtp(newOtp);

        if (text && index < length - 1) {
            inputs.current[index + 1]?.focus();
        }

        if (newOtp.every(digit => digit !== '')) {
            onComplete(newOtp.join(''));
        }
    };

    const handleKeyPress = (e: any, index: number) => {
        if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
            inputs.current[index - 1]?.focus();
        }
    };

    return (
        <View style={styles.container}>
            {otp.map((digit, index) => (
                <TextInput
                    key={index}
                    ref={(ref) => { inputs.current[index] = ref; }}
                    style={[
                        styles.input,
                        {
                            color: textColor,
                            borderColor: digit ? accentColor : borderColor,
                            backgroundColor: cardBg
                        }
                    ]}
                    value={digit}
                    placeholder="-"
                    placeholderTextColor={borderColor}
                    accessibilityLabel={`Digit ${index + 1}`}
                    onChangeText={(text) => handleChange(text, index)}
                    onKeyPress={(e) => handleKeyPress(e, index)}
                    keyboardType="number-pad"
                    maxLength={1}
                    autoFocus={index === 0}
                />
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        marginVertical: 24,
    },
    input: {
        width: 48,
        height: 56,
        borderWidth: 2,
        borderRadius: 12,
        textAlign: 'center',
        fontSize: 24,
        fontWeight: 'bold',
    }
});
