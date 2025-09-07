import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  SafeAreaView,
  TextInput,
  Keyboard,
  TouchableWithoutFeedback,
} from 'react-native';
import DropDownPicker from 'react-native-dropdown-picker';
import { db } from './firebase';
import {
  collection,
  addDoc,
  Timestamp,
  getDocs,
  query,
  where,
  doc,
  getDoc,
  setDoc,
} from 'firebase/firestore';
import { getUID } from './UserSession';
import { useFontSize } from './FontSizeContext';
import { useTheme } from './ThemeContext';
import { FontStyles } from './FontStyles';
import Toast from 'react-native-toast-message';
import { useRoute } from '@react-navigation/native';
import { Modal, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons'; 



export default function RequesterPromptSetup() {
  const { theme } = useTheme();
  const { fontSize } = useFontSize();
  const [customPromptText, setCustomPromptText] = useState('');

  const [creatorOpen, setCreatorOpen] = useState(false);
  const [frequencyOpen, setFrequencyOpen] = useState(false);

  const [requesterName, setRequesterName] = useState('');
  const [creators, setCreators] = useState([]);
  const [selectedCreator, setSelectedCreator] = useState(null);
  const route = useRoute();
const prefillCreatorUID = route.params?.prefillCreatorUID || null;
const prefillCreatorName = route.params?.prefillCreatorName || '';
const [showCustomInfo, setShowCustomInfo] = useState(false);

  const [frequencies, setFrequencies] = useState([
    { label: 'Daily', value: 'daily' },
    { label: 'Weekly', value: 'weekly' },
    { label: 'Biweekly', value: 'biweekly' },
    { label: 'Monthly', value: 'monthly' },
  ]);
  const [selectedFrequency, setSelectedFrequency] = useState(null);

  const [categories, setCategories] = useState([
    { label: 'Roots & Heritage', value: 'roots' },
    { label: 'Life’s Challenges & Growth', value: 'challenges' },
    { label: 'Lessons & Wisdom', value: 'wisdom' },
    { label: 'Personal Quirks & Stories', value: 'quirks' },
    { label: 'Love, Friendship & Relationships', value: 'relationships' },
    { label: 'Family & Parenting', value: 'family' },
    { label: 'Rapid Fire / Light-Hearted', value: 'light' },
    { label: 'Voices & Perspectives', value: 'voices' },
    { label: 'Milestones & Reflections', value: 'milestones' },
  ]);
  const [selectedCategories, setSelectedCategories] = useState([]);

  const [questionsByCategory, setQuestionsByCategory] = useState({
    roots: [
      "How far back can you trace your family tree? Who were your ancestors?",
      "What was your hometown like when you were growing up?",
      "Can you describe a traditional celebration or ritual from your childhood?",
      "What’s one saying or proverb your elders always repeated?",
      "How did your parents meet?",
    ],
    challenges: [
      "What was the hardest decision you ever had to make?",
      "Have you ever failed at something you really cared about? What did it teach you?",
      "Was there a moment when you had to stand up for yourself or someone else?",
      "How did you navigate tough financial times or personal loss?",
      "What advice would you give your younger self during a hard time?",
    ],
    wisdom: [
      "What’s the most important lesson life has taught you?",
      "What do you believe is the key to a strong relationship or marriage?",
      "What advice would you give about raising children?",
      "What’s one principle you live by no matter what?",
      "How do you define success?",
    ],
    quirks: [
      "What’s a funny or embarrassing story you’ve never told me?",
      "Do you have a strange habit or superstition?",
      "What’s something people often misunderstand about you?",
      "What kind of student were you in school?",
      "If your life were a movie, what would the title be?",
    ],
    relationships: [
      "How did you fall in love for the first time?",
      "What was your wedding day like?",
      "Who was your childhood best friend? What made them special?",
      "What did your parents or grandparents teach you about love?",
      "What’s a friendship you cherish to this day?",
    ],
    family: [
      "What was it like becoming a parent for the first time?",
      "How did you choose my name?",
      "What values did you try to raise your children with?",
      "What did your parents do well, and what did you do differently?",
      "What makes our family unique?",
    ],
    light: [
      "What’s the weirdest thing you’ve ever eaten?",
      "If you could teleport anywhere right now, where would you go?",
      "What’s a movie you’ve watched over and over again?",
      "What’s something silly you believed as a child?",
      "What song always makes you smile?",
    ],
    voices: [
      "What do you want me to know about your daily life?",
      "What makes you happy or laugh every day?",
      "What is your biggest dream for the future?",
      "What’s something you’re proud of recently?",
      "What does family mean to you?",
      "If you could teach me one thing about your culture, what would it be?",
      "What’s your favorite memory so far from school or your community?",
    ],
    milestones: [
      "What are the three most important moments of your life so far?",
      "What’s something you wish you had done differently?",
      "How do you want to be remembered?",
      "What advice would you give someone starting out in life?",
      "What are you most grateful for right now?",
    ],
  });
  const [selectedQuestions, setSelectedQuestions] = useState([]);
const [showInfoModal, setShowInfoModal] = useState(false);

  const getFontSize = () => {
    if (fontSize === 'small') return 14;
    if (fontSize === 'large') return 20;
    return 16;
  };
useEffect(() => {
  if (route.params?.prefillCreatorUID) {
    setSelectedCreator(route.params.prefillCreatorUID);
  }
}, [route.params]);

useEffect(() => {
  // If there’s only one eligible Story Teller, pick it automatically
  if (!prefillCreatorUID && creators.length === 1 && !selectedCreator) {
    setSelectedCreator(creators[0].value);
    setCreatorOpen(false); // optional: close the dropdown
  }
}, [creators, prefillCreatorUID, selectedCreator]);

useEffect(() => {
  const fetchCreatorsAndRequester = async () => {
    const uid = await getUID();
    if (!uid) {
      console.warn('UID not available');
      return;
    }

    try {
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (userDoc.exists()) {
        setRequesterName(userDoc.data().fullName || '');
      }

      const snapshot = await getDocs(
        query(collection(db, 'users', uid, 'connections'), where('status', '==', 'accepted'))
      );

      const filteredCreators = [];

      for (const connDoc of snapshot.docs) {
        const data = connDoc.data();
        const otherUID = data.creatorUID === uid ? data.requesterUID : data.creatorUID;

        const otherUserDoc = await getDoc(doc(db, 'users', otherUID));
        if (otherUserDoc.exists() && otherUserDoc.data().roles?.isTeller) {
          filteredCreators.push({
            label: data.contactName || 'Story Teller',
            value: otherUID,
            inviteCode: data.inviteCode || '',
          });
        }
      }

      setCreators(filteredCreators);
    } catch (error) {
      console.error('Error fetching creators or requester name:', error);
    }
  };

  fetchCreatorsAndRequester();
}, []);



  const toggleQuestion = (question) => {
    if (selectedQuestions.includes(question)) {
      setSelectedQuestions(selectedQuestions.filter((q) => q !== question));
    } else {
      setSelectedQuestions([...selectedQuestions, question]);
    }
  };

const handleSend = async () => {
  const creatorUID = selectedCreator;

  // Validation: check for all mandatory fields
  if (!creatorUID || !selectedFrequency || selectedQuestions.length === 0) {
    let missingFields = [];

    if (!creatorUID) missingFields.push('Story Teller');
    if (!selectedFrequency) missingFields.push('Frequency');
    if (selectedQuestions.length === 0) missingFields.push('at least one question');

    Toast.show({
      type: 'error',
      text1: 'Missing Fields',
      text2: `Please select ${missingFields.join(', ')}.`,
    });
    return;
  }

  try {
    const requesterUID = await getUID(); // ✅ FIXED
    if (!requesterUID) throw new Error('User ID not available');

    const requesterDoc = await getDoc(doc(db, 'users', requesterUID));
    const creatorDoc = await getDoc(doc(db, 'users', creatorUID));

    const requesterName = requesterDoc.exists()
      ? requesterDoc.data().fullName || 'Unknown'
      : 'Unknown';

    const creatorName = creatorDoc.exists()
      ? creatorDoc.data().fullName || 'Unknown'
      : 'Unknown';

    const seriesId = `${requesterUID}_${Date.now()}`;

    await Promise.all(
      selectedQuestions.map((questionText) => {
       const category = Object.keys(questionsByCategory).find((cat) =>
        questionsByCategory[cat].includes(questionText)
        ) || 'custom';


        return addDoc(collection(db, 'prompts'), {
          requesterUID,
          creatorUID,
          requesterName,
          creatorName,
          frequency: selectedFrequency,
          category,
          questionText,
          sentAt: null,
          answered: false,
          sent: false,
          responseVideoURL: null,
          seriesId,
        });
      })
    );

    await setDoc(doc(db, 'users', requesterUID, 'promptSettings', creatorUID), {
      frequency: selectedFrequency,
      creatorUID,
      createdAt: Timestamp.now(),
    });

    await setDoc(doc(db, 'promptSeries', seriesId), {
      seriesId,
      frequency: selectedFrequency,
      requesterUID,
      createdAt: Timestamp.now(),
    });

    Toast.show({ type: 'success', text1: 'Questions sent successfully' });

    // Clear fields
    setSelectedCreator(null);
    setSelectedFrequency(null);
    setSelectedCategories([]);
    setSelectedQuestions([]);
  } catch (error) {
    console.error('Error sending prompts:', error);
    Toast.show({
      type: 'error',
      text1: 'Error',
      text2: 'Failed to send questions. Please try again.',
    });
  }
};



  const styles = StyleSheet.create({
    container: {
      padding: 20,
      backgroundColor: theme.background,
    },
    dropdown: { marginBottom: 16, borderColor: theme.border },
    dropdownContainer: { borderColor: theme.border },
    item: {
      padding: 12,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 8,
      marginBottom: 8,
    },
    selectedItem: {
      padding: 12,
      borderWidth: 1,
      borderColor: theme.primary,
      backgroundColor: theme.surface,
      borderRadius: 8,
      marginBottom: 8,
    },
 sendButton: {
  position: 'absolute',
  bottom: 20,
  left: 20,
  right: 20,
  backgroundColor: theme.primary,
  padding: 16,
  borderRadius: 12,
  alignItems: 'center',
  zIndex: 100,
},

  });

 return (
  <>
    <SafeAreaView
      style={{ marginTop: 5, backgroundColor: theme.background }}
      edges={['top']}
    />

    <SafeAreaView style={{ flex: 1 }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={80}
      >
  <ScrollView
    style={styles.container}
    contentContainerStyle={{ paddingBottom: 100 }}
    keyboardShouldPersistTaps="always"
  >

          <Text
            style={[
              FontStyles.semiBold,
              {
                fontSize: getFontSize() + 6,
                color: theme.primary,
                marginBottom: 20,
              },
            ]}
          >
            Set Up a New Question
          </Text>

          {/* Creator Dropdown */}
          <View style={{ zIndex: 3000 }}>
            <Text
              style={[
                FontStyles.medium,
                { fontSize: getFontSize(), color: theme.text, marginBottom: 8 },
              ]}
            >
              Select Story Teller
            </Text>
            <DropDownPicker
              open={creatorOpen}
              setOpen={setCreatorOpen}
              value={selectedCreator}
              items={creators}
              setValue={setSelectedCreator}
              setItems={setCreators}
              placeholder="Choose a Story Teller"
              style={styles.dropdown}
              dropDownContainerStyle={styles.dropdownContainer}
              listMode="SCROLLVIEW"
              textStyle={{ fontSize: getFontSize() }}
            />
          </View>

          {/* Frequency Dropdown */}
          <View style={{ zIndex: 2000 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginTop: 16,
                marginBottom: 8,
              }}
            >
              <Text
                style={[
                  FontStyles.medium,
                  { fontSize: getFontSize(), color: theme.text },
                ]}
              >
                Select Frequency
              </Text>
              <Pressable
                onPress={() => setShowInfoModal(true)}
                style={{ marginLeft: 6 }}
              >
                <Ionicons
                  name="information-circle-outline"
                  size={20}
                  color={theme.text}
                />
              </Pressable>
            </View>
            <DropDownPicker
              open={frequencyOpen}
              setOpen={setFrequencyOpen}
              value={selectedFrequency}
              items={frequencies}
              setValue={setSelectedFrequency}
              setItems={setFrequencies}
              placeholder="Choose Frequency"
              style={styles.dropdown}
              dropDownContainerStyle={styles.dropdownContainer}
              listMode="SCROLLVIEW"
              textStyle={{ fontSize: getFontSize() }}
            />
          </View>

          {/* Categories & Questions */}
          <Text
            style={[
              FontStyles.medium,
              {
                fontSize: getFontSize(),
                color: theme.text,
                marginTop: 16,
                marginBottom: 8,
              },
            ]}
          >
            Select Categories & Questions
          </Text>
          {categories.map((cat) => (
            <View key={cat.value} style={{ marginBottom: 10 }}>
              <TouchableOpacity
                style={
                  selectedCategories.includes(cat.value)
                    ? styles.selectedItem
                    : styles.item
                }
                onPress={() =>
                  setSelectedCategories((prev) =>
                    prev.includes(cat.value)
                      ? prev.filter((c) => c !== cat.value)
                      : [...prev, cat.value]
                  )
                }
              >
                <Text
                  style={[
                    FontStyles.regular,
                    { fontSize: getFontSize(), color: theme.text },
                  ]}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>

              {selectedCategories.includes(cat.value) && (
                <View style={{ marginLeft: 30 }}>
                  {questionsByCategory[cat.value].map((q, idx) => (
                    <TouchableOpacity
                      key={idx}
                      style={
                        selectedQuestions.includes(q)
                          ? styles.selectedItem
                          : styles.item
                      }
                      onPress={() => toggleQuestion(q)}
                    >
                      <Text
                        style={[
                          FontStyles.regular,
                          { fontSize: getFontSize(), color: theme.text },
                        ]}
                      >
                        {q}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          ))}
          {/* Custom Prompt Input */}
{/* Custom Prompt Input */}
<View style={{ marginTop: 20 }}>
 <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
  <Text style={[FontStyles.medium, { fontSize: getFontSize(), color: theme.text }]}>
    Or Write Your Own Question
  </Text>
  <TouchableOpacity onPress={() => setShowCustomInfo(true)} style={{ marginLeft: 6 }}>
    <Ionicons name="information-circle-outline" size={18} color={theme.textFaint} />
  </TouchableOpacity>
</View>


  <View style={{ borderWidth: 1, borderColor: theme.border, borderRadius: 8, padding: 12, backgroundColor: theme.surface }}>
    <Text
      style={[FontStyles.regular, { fontSize: getFontSize(), color: theme.textFaint, marginBottom: 6 }]}
    >
      Custom Prompt:
    </Text>

    <TextInput
      value={customPromptText}
      onChangeText={setCustomPromptText}
      placeholder="Type your own question..."
      placeholderTextColor={theme.textFaint}
      multiline
      returnKeyType="done"
      blurOnSubmit={true}
      onSubmitEditing={() => Keyboard.dismiss()}
      style={{
        color: theme.text,
        fontSize: getFontSize(),
        minHeight: 60,
        textAlignVertical: 'top',
      }}
    />

    <TouchableOpacity
      style={{
        marginTop: 10,
        alignSelf: 'flex-end',
        backgroundColor: theme.primary,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 8,
      }}
      onPress={() => {
        const trimmed = customPromptText.trim();
        if (!trimmed) {
          Toast.show({ type: 'error', text1: 'Prompt cannot be empty.' });
          return;
        }
        if (selectedQuestions.includes(trimmed)) {
          Toast.show({ type: 'info', text1: 'Prompt already added.' });
          return;
        }
        setSelectedQuestions([...selectedQuestions, trimmed]);
        setCustomPromptText('');
        Toast.show({ type: 'success', text1: 'Custom prompt added!' });
      }}
    >
      <Text style={[FontStyles.semiBold, { fontSize: getFontSize(), color: theme.accent }]}>
        Add Prompt
      </Text>
    </TouchableOpacity>
  </View>

  {/* ✅ Display added custom prompts */}
  {selectedQuestions.filter(q =>
    !Object.values(questionsByCategory).some(list => list.includes(q))
  ).length > 0 && (
    <View style={{ marginTop: 12 }}>
      <Text style={[FontStyles.medium, { fontSize: getFontSize(), color: theme.text, marginBottom: 4 }]}>
        Custom Prompts Added:
      </Text>
      {selectedQuestions
        .filter(q => !Object.values(questionsByCategory).some(list => list.includes(q)))
        .map((q, idx) => (
          <View
            key={`custom-${idx}`}
            style={{
              borderWidth: 1,
              borderColor: theme.border,
              backgroundColor: theme.surface,
              padding: 10,
              borderRadius: 6,
              marginBottom: 6,
            }}
          >
            <Text style={[FontStyles.regular, { fontSize: getFontSize(), color: theme.text }]}>
              {q}
            </Text>
          </View>
        ))}
    </View>
  )}
</View>

<Modal visible={showCustomInfo} transparent animationType="fade">
  <Pressable
    onPress={() => setShowCustomInfo(false)}
    style={{
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    }}
  >
    <View style={{ backgroundColor: 'white', padding: 20, borderRadius: 10 }}>
      <Text style={[FontStyles.regular, { fontSize: getFontSize(), color: '#000' }]}>
        Type your question, then tap "Add Prompt" to include it in your list. When you're done, tap "Send Questions" to submit them.
      </Text>
    </View>
  </Pressable>
</Modal>


          {/* Info Modal */}
          <Modal visible={showInfoModal} transparent animationType="fade">
            <Pressable
              onPress={() => setShowInfoModal(false)}
              style={{
                flex: 1,
                backgroundColor: 'rgba(0,0,0,0.5)',
                justifyContent: 'center',
                alignItems: 'center',
                padding: 20,
              }}
            >
              <View
                style={{ backgroundColor: 'white', padding: 20, borderRadius: 10 }}
              >
                <Text
                  style={[
                    FontStyles.regular,
                    { fontSize: getFontSize(), color: '#000' },
                  ]}
                >
                  One prompt will be sent at a time based on the selected frequency. After all prompts are answered, you’ll be reminded to send more.
                </Text>
              </View>
            </Pressable>
          </Modal>
  </ScrollView>

        {/* Send Button */}
        <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
          <Text
            style={[
              FontStyles.semiBold,
              { fontSize: getFontSize(), color: theme.accent },
            ]}
          >
            Send Questions
          </Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
    <Toast />
  </>
);

}
