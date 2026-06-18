/* ═══════════════════════════════════════════════════════════════
   AppForge Studio — Code Generator
   Converts the visual project into framework-specific code:
   React Native, Flutter, HTML/CSS, SwiftUI
   ═══════════════════════════════════════════════════════════════ */

const CodeGen = {

    // ═════════ React Native ═════════
    reactNative(project) {
        const screens = project.screens.map((screen, idx) => {
            const compCode = screen.components.map(c => this.rnComponent(c)).join('\n          ');
            const screenName = this.toPascalCase(screen.name);
            return `// ═══ ${screenName} Screen ═══
function ${screenName}Screen({ navigation }) {
  return (
    <SafeAreaView style={styles.container}>
${compCode}
    </SafeAreaView>
  );
}`;
        }).join('\n\n');

        const styles = this.rnStyles(project);

        return `import React from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  Image, ScrollView, Switch, SafeAreaView,
  StyleSheet, Dimensions,
} from 'react-native';

const { width } = Dimensions.get('window');

${screens}

const styles = StyleSheet.create({
${styles}
});

export default function App() {
  return <HomeScreen />;
`;
    },

    rnComponent(comp) {
        const p = comp.props;
        switch (comp.type) {
            case 'text':
                return `      <Text style={{ fontSize: ${p.fontSize}, fontWeight: '${p.fontWeight}', color: '${p.color}', textAlign: '${p.textAlign}', paddingHorizontal: ${p.padding.horizontal || p.padding.left}, paddingVertical: ${p.padding.top} }}>
        ${JSON.stringify(p.text)}
      </Text>`;

            case 'heading':
                return `      <Text style={{ fontSize: ${p.fontSize}, fontWeight: '${p.fontWeight}', color: '${p.color}', textAlign: '${p.textAlign}', paddingHorizontal: ${p.padding.left} }}>
        ${JSON.stringify(p.text)}
      </Text>`;

            case 'button':
                return `      <TouchableOpacity style={{ backgroundColor: '${p.bgColor}', borderRadius: ${p.borderRadius}, paddingVertical: ${p.paddingV}, paddingHorizontal: ${p.paddingH}, marginHorizontal: ${p.margin.left}, marginTop: ${p.margin.top}, marginBottom: ${p.margin.bottom}${p.shadow ? `, shadowColor: '${p.bgColor}', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4` : ''} }}
        activeOpacity={0.8}
        onPress={() => console.log('${p.text} pressed')}>
        <Text style={{ color: '${p.textColor}', fontSize: ${p.fontSize}, fontWeight: '${p.fontWeight}', textAlign: 'center' }}>
          ${p.icon || ''} ${JSON.stringify(p.text)}
        </Text>
      </TouchableOpacity>`;

            case 'image':
                return `      <Image source={{ uri: ${JSON.stringify(p.src)} }}
        style={{ width: ${p.width === '100%' ? 'width - 32' : p.width}, height: ${p.height}, borderRadius: ${p.borderRadius}, resizeMode: '${p.objectFit === 'cover' ? 'cover' : 'contain'}, marginHorizontal: ${p.margin.left} }}
      />`;

            case 'avatar':
                return `      <Image source={{ uri: ${JSON.stringify(p.src)} }}
        style={{ width: ${p.size}, height: ${p.size}, borderRadius: ${p.borderRadius}, marginHorizontal: ${p.margin.left} }}
      />`;

            case 'icon':
                return `      <Text style={{ fontSize: ${p.size}, marginHorizontal: ${p.margin.left} }}>${p.emoji}</Text>`;

            case 'card':
                return `      <View style={{ backgroundColor: '${p.bgColor}', borderRadius: ${p.borderRadius}, padding: ${p.padding}, marginHorizontal: ${p.margin.left}, marginTop: ${p.margin.top}, marginBottom: ${p.margin.bottom}${p.shadow ? ', shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 3' : ''}}}>
        ${p.title ? `<Text style={{ fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 8 }}>${JSON.stringify(p.title)}</Text>` : ''}
        <Text style={{ fontSize: 14, color: '#374151' }}>${JSON.stringify(p.subtitle || '卡片內容')}</Text>
      </View>`;

            case 'textInput':
                return `      <View style={{ marginHorizontal: ${p.margin.left}, marginTop: ${p.margin.top}, marginBottom: ${p.margin.bottom} }}>
        ${p.label ? `<Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 }}>${JSON.stringify(p.label)}</Text>` : ''}
        <TextInput
          placeholder={${JSON.stringify(p.placeholder)}}
          style={{ backgroundColor: '${p.bgColor}', borderWidth: 1.5, borderColor: '${p.borderColor}', borderRadius: ${p.borderRadius}, padding: 12, fontSize: ${p.fontSize}, color: '${p.textColor}' }}
        />
      </View>`;

            case 'textArea':
                return `      <View style={{ marginHorizontal: ${p.margin.left}, marginTop: ${p.margin.top}, marginBottom: ${p.margin.bottom} }}>
        ${p.label ? `<Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 }}>${JSON.stringify(p.label)}</Text>` : ''}
        <TextInput
          placeholder={${JSON.stringify(p.placeholder)}}
          multiline
          numberOfLines={${p.rows}}
          style={{ backgroundColor: '${p.bgColor}', borderWidth: 1.5, borderColor: '${p.borderColor}', borderRadius: ${p.borderRadius}, padding: 12, fontSize: 15, minHeight: ${p.rows * 22} }}
        />
      </View>`;

            case 'switch':
                return `      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 }}>
        <Text style={{ fontSize: 15, fontWeight: '500', color: '#374151' }}>${JSON.stringify(p.label)}</Text>
        <Switch value={${p.checked}} onValueChange={() => {}} trackColor={{ false: '#d1d5db', true: '${p.activeColor}' }} />
      </View>`;

            case 'divider':
                return `      <View style={{ height: ${p.thickness}, backgroundColor: '${p.color}', marginHorizontal: ${p.margin.left}, marginVertical: ${p.margin.top} }} />`;

            case 'spacer':
                return `      <View style={{ height: ${p.height} }} />`;

            case 'container':
                return `      <View style={{ flexDirection: '${p.direction === 'column' ? 'column' : 'row'}', justifyContent: '${p.justify}', alignItems: '${p.align}', gap: ${p.gap}${p.bgColor !== 'transparent' ? `, backgroundColor: '${p.bgColor}'` : ''}, borderRadius: ${p.borderRadius}, padding: ${p.padding.top} }}>
        {/* 子元件放這裡 */}
      </View>`;

            case 'navBar':
                return `      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '${p.bgColor}'${p.borderBottom ? ", borderBottomWidth: 1, borderBottomColor: '#e5e7eb'" : ''} }}>
        <Text style={{ fontSize: 22, color: '${p.textColor}' }}>${p.leftIcon}</Text>
        <Text style={{ fontSize: 17, fontWeight: '600', color: '${p.textColor}' }}>${JSON.stringify(p.title)}</Text>
        <Text style={{ fontSize: 22, color: '${p.textColor}' }}>${p.rightIcon}</Text>
      </View>`;

            case 'tabBar':
                const tabs = p.tabs.split(',').map(t => t.trim());
                return `      <View style={{ flexDirection: 'row', backgroundColor: '${p.bgColor}', borderTopWidth: 1, borderTopColor: '#e5e7eb' }}>
        ${tabs.map((t, i) => {
                    const parts = t.split(' ');
                    return `{/* Tab ${i} */}\n        <TouchableOpacity style={{ flex: 1, alignItems: 'center', paddingVertical: 8 }} onPress={() => {}}>
          <Text style={{ fontSize: 22 }}>${parts[0] || ''}</Text>
          <Text style={{ fontSize: 10, fontWeight: '${i === p.activeIndex ? '600' : '400'}', color: '${i === p.activeIndex ? p.activeColor : p.textColor}' }}>${parts.slice(1).join(' ') || t}</Text>
        </TouchableOpacity>`;
                }).join('\n        ')}
      </View>`;

            case 'list':
                return `      <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: '${p.bgColor}'${p.showDivider ? ", borderBottomWidth: 1, borderBottomColor: '#f3f4f6'" : ''} }}
        onPress={() => {}}>
        <Text style={{ fontSize: 24, marginRight: 12 }}>${p.icon}</Text>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '500', color: '#111827' }}>${JSON.stringify(p.title)}</Text>
          ${p.subtitle ? `<Text style={{ fontSize: 13, color: '#9ca3af', marginTop: 2 }}>${JSON.stringify(p.subtitle)}</Text>` : ''}
        </View>
        ${p.showChevron ? `<Text style={{ fontSize: 18, color: '#d1d5db' }}>›</Text>` : ''}
      </TouchableOpacity>`;

            case 'badge':
                return `      <View style={{ alignSelf: 'flex-start', backgroundColor: '${p.bgColor}', paddingHorizontal: 8, paddingVertical: 3, borderRadius: ${p.borderRadius}, marginHorizontal: ${p.margin.left} }}>
        <Text style={{ color: '${p.textColor}', fontSize: ${p.fontSize}, fontWeight: '700' }}>${JSON.stringify(p.text)}</Text>
      </View>`;

            case 'progressBar':
                return `      <View style={{ marginHorizontal: ${p.margin.left}, marginTop: ${p.margin.top}, marginBottom: ${p.margin.bottom} }}>
        <View style={{ width: '100%', height: ${p.height}, backgroundColor: '${p.trackColor}', borderRadius: ${p.borderRadius}, overflow: 'hidden' }}>
          <View style={{ width: '${p.progress}%', height: '100%', backgroundColor: '${p.barColor}', borderRadius: ${p.borderRadius} }} />
        </View>
      </View>`;

            default:
                return `      {/* ${comp.type} */}`;
        }
    },

    rnStyles(project) {
        return `  container: {
    flex: 1,
    backgroundColor: '${project.theme?.bg || '#ffffff'}',
  },`;
    },

    // ═════════ Flutter ═════════
    flutter(project) {
        const screens = project.screens.map((screen, idx) => {
            const widgets = screen.components.map(c => this.flutterComponent(c, '      ')).join(',\n');
            const className = this.toPascalCase(screen.name);
            return `class ${className}Screen extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Color(0xFF${(project.theme?.bg || '#ffffff').replace('#', '')}),
      body: SafeArea(
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
${widgets}
            ],
          ),
        ),
      ),
    );
  }
}`;
        }).join('\n\n');

        return `import 'package:flutter/material.dart';

void main() => runApp(MyApp());

class MyApp extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: '${project.name}',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        primaryColor: Color(0xFF${(project.theme?.primary || '#6366f1').replace('#', '')}),
        scaffoldBackgroundColor: Color(0xFF${(project.theme?.bg || '#ffffff').replace('#', '')}),
        fontFamily: 'SF Pro Display',
      ),
      home: HomeScreen(),
    );
  }
}

${screens}`;
    },

    flutterComponent(comp, indent = '      ') {
        const p = comp.props;
        const hex = (c) => `Color(0xFF${(c || '#000000').replace('#', '')})`;
        switch (comp.type) {
            case 'text':
                return `${indent}Text(
${indent}  ${JSON.stringify(p.text)},
${indent}  style: TextStyle(fontSize: ${p.fontSize}.0, fontWeight: FontWeight.w${p.fontWeight}, color: ${hex(p.color)}),
${indent})`;

            case 'heading':
                return `${indent}Text(
${indent}  ${JSON.stringify(p.text)},
${indent}  style: TextStyle(fontSize: ${p.fontSize}.0, fontWeight: FontWeight.w${p.fontWeight}, color: ${hex(p.color)}),
${indent})`;

            case 'button':
                return `${indent}Container(
${indent}  width: double.infinity,
${indent}  margin: EdgeInsets.symmetric(horizontal: ${p.margin.left}.0, vertical: ${p.margin.top}.0),
${indent}  child: ElevatedButton(
${indent}    onPressed: () { print('${p.text}'); },
${indent}    style: ElevatedButton.styleFrom(
${indent}      backgroundColor: ${hex(p.bgColor)},
${indent}      foregroundColor: ${hex(p.textColor)},
${indent}      padding: EdgeInsets.symmetric(vertical: ${p.paddingV}.0, horizontal: ${p.paddingH}.0),
${indent}      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(${p.borderRadius}.0)),
${indent}    ),
${indent}    child: Text(${JSON.stringify(p.text)}, style: TextStyle(fontSize: ${p.fontSize}.0, fontWeight: FontWeight.w${p.fontWeight})),
${indent}  ),
${indent})`;

            case 'image':
                return `${indent}Container(
${indent}  margin: EdgeInsets.symmetric(horizontal: ${p.margin.left}.0, vertical: ${p.margin.top}.0),
${indent}  child: ClipRRect(
${indent}    borderRadius: BorderRadius.circular(${p.borderRadius}.0),
${indent}    child: Image.network(
${indent}      ${JSON.stringify(p.src)},
${indent}      width: double.infinity,
${indent}      height: ${p.height}.0,
${indent}      fit: BoxFit.${p.objectFit === 'cover' ? 'cover' : 'contain'},
${indent}    ),
${indent}  ),
${indent})`;

            case 'avatar':
                return `${indent}Container(
${indent}  margin: EdgeInsets.all(${p.margin.left}.0),
${indent}  child: ClipRRect(
${indent}    borderRadius: BorderRadius.circular(${p.borderRadius}.0),
${indent}    child: Image.network(${JSON.stringify(p.src)}, width: ${p.size}.0, height: ${p.size}.0, fit: BoxFit.cover),
${indent}  ),
${indent})`;

            case 'card':
                return `${indent}Container(
${indent}  margin: EdgeInsets.symmetric(horizontal: ${p.margin.left}.0, vertical: ${p.margin.top}.0),
${indent}  padding: EdgeInsets.all(${p.padding}.0),
${indent}  decoration: BoxDecoration(
${indent}    color: ${hex(p.bgColor)},
${indent}    borderRadius: BorderRadius.circular(${p.borderRadius}.0),
${indent}    boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.08), blurRadius: 12, offset: Offset(0, 2))],
${indent}  ),
${indent}  child: Column(
${indent}    crossAxisAlignment: CrossAxisAlignment.start,
${indent}    children: [
${p.title ? `${indent}      Text(${JSON.stringify(p.title)}, style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: Color(0xFF111827))),\n` : ''}${indent}      Text(${JSON.stringify(p.subtitle || '卡片內容')}, style: TextStyle(fontSize: 14, color: Color(0xFF374151))),
${indent}    ],
${indent}  ),
${indent})`;

            case 'textInput':
                return `${indent}Container(
${indent}  margin: EdgeInsets.symmetric(horizontal: ${p.margin.left}.0, vertical: ${p.margin.top}.0),
${indent}  child: Column(
${indent}    crossAxisAlignment: CrossAxisAlignment.start,
${indent}    children: [
${p.label ? `${indent}      Text(${JSON.stringify(p.label)}, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Color(0xFF374151))),\n${indent}      SizedBox(height: 6),\n` : ''}${indent}      TextField(
${indent}        decoration: InputDecoration(
${indent}          hintText: ${JSON.stringify(p.placeholder)},
${indent}          filled: true,
${indent}          fillColor: ${hex(p.bgColor)},
${indent}          border: OutlineInputBorder(borderRadius: BorderRadius.circular(${p.borderRadius}.0)),
${indent}        ),
${indent}      ),
${indent}    ],
${indent}  ),
${indent})`;

            case 'divider':
                return `${indent}Divider(height: ${p.thickness}.0, thickness: ${p.thickness}.0, color: ${hex(p.color)}, indent: ${p.margin.left}.0, endIndent: ${p.margin.left}.0)`;

            case 'spacer':
                return `${indent}SizedBox(height: ${p.height}.0)`;

            case 'switch':
                return `${indent}SwitchListTile(
${indent}  title: Text(${JSON.stringify(p.label)}, style: TextStyle(fontSize: 15, color: Color(0xFF374151))),
${indent}  value: ${p.checked},
${indent}  onChanged: (v) {},
${indent}  activeColor: ${hex(p.activeColor)},
${indent})`;

            case 'navBar':
                return `${indent}Container(
${indent}  padding: EdgeInsets.symmetric(horizontal: 16, vertical: 12),
${indent}  decoration: BoxDecoration(color: ${hex(p.bgColor)}${p.borderBottom ? ', border: Border(bottom: BorderSide(color: Color(0xFFe5e7eb)))' : ''}),
${indent}  child: Row(
${indent}    mainAxisAlignment: MainAxisAlignment.spaceBetween,
${indent}    children: [
${indent}      Text('${p.leftIcon}', style: TextStyle(fontSize: 22, color: ${hex(p.textColor)})),
${indent}      Text(${JSON.stringify(p.title)}, style: TextStyle(fontSize: 17, fontWeight: FontWeight.w600, color: ${hex(p.textColor)})),
${indent}      Text('${p.rightIcon}', style: TextStyle(fontSize: 22, color: ${hex(p.textColor)})),
${indent}    ],
${indent}  ),
${indent})`;

            case 'list':
                return `${indent}Container(
${indent}  decoration: BoxDecoration(color: ${hex(p.bgColor)}${p.showDivider ? ', border: Border(bottom: BorderSide(color: Color(0xFFf3f4f6)))' : ''}),
${indent}  child: ListTile(
${indent}    leading: Text('${p.icon}', style: TextStyle(fontSize: 24)),
${indent}    title: Text(${JSON.stringify(p.title)}, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w500, color: Color(0xFF111827))),
${indent}    subtitle: ${p.subtitle ? `Text(${JSON.stringify(p.subtitle)}, style: TextStyle(fontSize: 13, color: Color(0xFF9ca3af)))` : 'null'},
${indent}    trailing: ${p.showChevron ? "Icon(Icons.chevron_right, color: Color(0xFFd1d5db))" : 'null'},
${indent}    onTap: () {},
${indent}  ),
${indent})`;

            case 'badge':
                return `${indent}Container(
${indent}  margin: EdgeInsets.symmetric(horizontal: ${p.margin.left}.0),
${indent}  padding: EdgeInsets.symmetric(horizontal: 8, vertical: 3),
${indent}  decoration: BoxDecoration(color: ${hex(p.bgColor)}, borderRadius: BorderRadius.circular(${p.borderRadius}.0)),
${indent}  child: Text(${JSON.stringify(p.text)}, style: TextStyle(color: ${hex(p.textColor)}, fontSize: ${p.fontSize}.0, fontWeight: FontWeight.w700)),
${indent})`;

            case 'progressBar':
                return `${indent}Container(
${indent}  margin: EdgeInsets.symmetric(horizontal: ${p.margin.left}.0, vertical: ${p.margin.top}.0),
${indent}  child: ClipRRect(
${indent}    borderRadius: BorderRadius.circular(${p.borderRadius}.0),
${indent}    child: LinearProgressIndicator(
${indent}      value: ${p.progress / 100},
${indent}      minHeight: ${p.height}.0,
${indent}      backgroundColor: ${hex(p.trackColor)},
${indent}      valueColor: AlwaysStoppedAnimation(${hex(p.barColor)}),
${indent}    ),
${indent}  ),
${indent})`;

            default:
                return `${indent}// ${comp.type} widget`;
        }
    },

    // ═════════ HTML/CSS ═════════
    html(project) {
        const screens = project.screens.map(screen => {
            const compHtml = screen.components.map(c => COMPONENTS[c.type]?.render(c.props) || '').join('\n        ');
            return `    <div class="screen" id="screen-${screen.id}"${screen.id === project.screens[0].id ? '' : ' style="display:none;"'}>
        ${compHtml}
    </div>`;
        }).join('\n\n');

        return `<!DOCTYPE html>
<html lang="zh-HK">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>${project.name}</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    background: ${project.theme?.bg || '#fff'};
    color: ${project.theme?.text || '#1f2937'};
    overflow-x: hidden;
}
.app-container {
    max-width: 500px;
    margin: 0 auto;
    min-height: 100vh;
    position: relative;
}
.screen { animation: fadeIn 0.3s ease; }
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
button, [role="button"] { cursor: pointer; border: none; font-family: inherit; }
img { display: block; max-width: 100%; }
</style>
</head>
<body>
<div class="app-container">
${screens}
</div>
</body>
</html>`;
    },

    // ═════════ SwiftUI ═════════
    swiftUI(project) {
        const mainScreen = project.screens[0];
        const views = mainScreen.components.map(c => this.swiftComponent(c)).join('\n        ');

        return `import SwiftUI

@main
struct ${this.toPascalCase(project.name)}App: App {
    var body: some Scene {
        WindowGroup {
            ${this.toPascalCase(mainScreen.name)}View()
        }
    }
}

struct ${this.toPascalCase(mainScreen.name)}View: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
${views}
            }
        }
        .background(Color(${(project.theme?.bg || '#ffffff').replace('#', '0xFF').substring(0, 8)}))
        .ignoresSafeArea(edges: .bottom)
    }
}

#Preview {
    ${this.toPascalCase(mainScreen.name)}View()
}`;
    },

    swiftComponent(comp) {
        const p = comp.props;
        switch (comp.type) {
            case 'text':
                return `                Text(${JSON.stringify(p.text)})
                    .font(.system(size: ${p.fontSize}, weight: .${this.swiftWeight(p.fontWeight)}))
                    .foregroundColor(Color(${p.color.replace('#', '0xFF').substring(0, 8)}))
                    .frame(maxWidth: .infinity, alignment: .${p.textAlign === 'center' ? 'center' : p.textAlign === 'right' ? 'trailing' : 'leading'})
                    .padding(.horizontal, ${p.padding?.left || 16})
                    .padding(.vertical, 8)`;

            case 'heading':
                return `                Text(${JSON.stringify(p.text)})
                    .font(.system(size: ${p.fontSize}, weight: .${this.swiftWeight(p.fontWeight)}))
                    .foregroundColor(Color(${p.color.replace('#', '0xFF').substring(0, 8)}))
                    .padding(.horizontal, ${p.padding?.left || 16})`;

            case 'button':
                return `                Button(action: {
                    print("${p.text} tapped")
                }) {
                    Text("${p.icon ? p.icon + ' ' : ''}${p.text}")
                        .font(.system(size: ${p.fontSize}, weight: .${this.swiftWeight(p.fontWeight)}))
                        .foregroundColor(Color(${p.textColor.replace('#', '0xFF').substring(0, 8)}))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, ${p.paddingV})
                        .background(Color(${p.bgColor.replace('#', '0xFF').substring(0, 8)}))
                        .clipShape(RoundedRectangle(cornerRadius: ${p.borderRadius}))
                }
                .padding(.horizontal, ${p.margin.left})`;

            case 'image':
                return `                AsyncImage(url: URL(string: ${JSON.stringify(p.src)})) { image in
                    image.resizable().aspectRatio(contentMode: .${p.objectFit === 'cover' ? 'fill' : 'fit'})
                } placeholder: {
                    Color.gray.opacity(0.2)
                }
                .frame(height: ${p.height})
                .clipShape(RoundedRectangle(cornerRadius: ${p.borderRadius}))
                .padding(.horizontal, ${p.margin.left})`;

            case 'card':
                return `                VStack(alignment: .leading, spacing: 8) {
                    ${p.title ? `Text(${JSON.stringify(p.title)}).font(.system(size: 16, weight: .bold))` : ''}
                    Text(${JSON.stringify(p.subtitle || '卡片內容')}).font(.system(size: 14)).foregroundColor(.gray)
                }
                .padding(${p.padding})
                .background(Color(${p.bgColor.replace('#', '0xFF').substring(0, 8)}))
                .clipShape(RoundedRectangle(cornerRadius: ${p.borderRadius}))
                .shadow(color: .black.opacity(0.08), radius: 12, y: 2)
                .padding(.horizontal, ${p.margin.left})`;

            case 'divider':
                return `                Rectangle()
                    .fill(Color(${p.color.replace('#', '0xFF').substring(0, 8)}))
                    .frame(height: ${p.thickness})
                    .padding(.horizontal, ${p.margin.left})`;

            case 'spacer':
                return `                Spacer().frame(height: ${p.height})`;

            case 'switch':
                return `                Toggle(${JSON.stringify(p.label)}, isOn: .constant(${p.checked}))
                    .padding(.horizontal, 16)
                    .padding(.vertical, 12)
                    .tint(Color(${p.activeColor.replace('#', '0xFF').substring(0, 8)}))`;

            case 'navBar':
                return `                HStack {
                    Text("${p.leftIcon}").font(.system(size: 22))
                    Spacer()
                    Text(${JSON.stringify(p.title)}).font(.system(size: 17, weight: .semibold))
                    Spacer()
                    Text("${p.rightIcon}").font(.system(size: 22))
                }
                .foregroundColor(Color(${p.textColor.replace('#', '0xFF').substring(0, 8)}))
                .padding(.horizontal, 16)
                .padding(.vertical, 12)
                .background(Color(${p.bgColor.replace('#', '0xFF').substring(0, 8)}))`;

            case 'badge':
                return `                Text(${JSON.stringify(p.text)})
                    .font(.system(size: ${p.fontSize}, weight: .bold))
                    .foregroundColor(Color(${p.textColor.replace('#', '0xFF').substring(0, 8)}))
                    .padding(.horizontal, 8)
                    .padding(.vertical, 3)
                    .background(Color(${p.bgColor.replace('#', '0xFF').substring(0, 8)}))
                    .clipShape(RoundedRectangle(cornerRadius: ${p.borderRadius}))
                    .padding(.leading, ${p.margin.left})`;

            case 'progressBar':
                return `                ProgressView(value: ${p.progress / 100})
                    .progressViewStyle(.linear)
                    .tint(Color(${p.barColor.replace('#', '0xFF').substring(0, 8)}))
                    .frame(height: ${p.height})
                    .padding(.horizontal, ${p.margin.left})`;

            default:
                return `                // ${comp.type}`;
        }
    },

    swiftWeight(w) {
        const map = { '300': 'light', '400': 'regular', '500': 'medium', '600': 'semibold', '700': 'bold', '800': 'heavy' };
        return map[w] || 'regular';
    },

    // ═════════ Utility ═════════
    toPascalCase(str) {
        return str.replace(/[^a-zA-Z0-9]/g, ' ')
            .split(' ')
            .filter(w => w.length > 0)
            .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
            .join('') || 'Home';
    },

    // Syntax highlight for code view
    highlight(code, lang) {
        let h = code
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');

        if (lang === 'react' || lang === 'html') {
            h = h.replace(/(\/\/.*$)/gm, '<span class="tok-comment">$1</span>')
                 .replace(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/g, '<span class="tok-string">$1$2$1</span>')
                 .replace(/\b(const|let|var|function|return|import|from|export|default|class|extends|if|else|for|while)\b/g, '<span class="tok-keyword">$1</span>')
                 .replace(/\b(\d+\.?\d*)\b/g, '<span class="tok-number">$1</span>');
        } else if (lang === 'flutter' || lang === 'swift') {
            h = h.replace(/(\/\/.*$)/gm, '<span class="tok-comment">$1</span>')
                 .replace(/(["'])((?:\\.|(?!\1)[^\\])*)\1/g, '<span class="tok-string">$1$2$1</span>')
                 .replace(/\b(class|extends|Widget|build|void|var|final|const|return|import|struct|var|let|func)\b/g, '<span class="tok-keyword">$1</span>')
                 .replace(/\b(\d+\.?\d*)\b/g, '<span class="tok-number">$1</span>');
        }
        return h;
    },

    // Generate code based on framework
    generate(project, framework) {
        switch (framework) {
            case 'react': return this.reactNative(project);
            case 'flutter': return this.flutter(project);
            case 'html': return this.html(project);
            case 'swift': return this.swiftUI(project);
            default: return this.reactNative(project);
        }
    },
};
