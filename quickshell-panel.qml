//@ pragma UseQApplication
import QtQuick
import QtWebEngine
import QtWebChannel
import Quickshell
import Quickshell.Io

ShellRoot {
    id: root
    property var panelWin: null

    function ensurePanel() {
        if (!panelWin) panelWin = panelComponent.createObject(root)
        panelWin.visible = true
    }

    IpcHandler {
        target: "panel"
        function toggle() {
            if (root.panelWin && root.panelWin.visible) {
                root.panelWin.visible = false
            } else {
                root.ensurePanel()
            }
        }
        function show() { root.ensurePanel() }
        function hide() { if (root.panelWin) root.panelWin.visible = false }
    }

    // Keeps process alive after killactive
    PanelWindow {
        visible: true
        implicitWidth: 0
        implicitHeight: 0
        color: "transparent"
        exclusiveZone: 0
    }

    Component.onCompleted: ensurePanel()

    Component {
        id: panelComponent

        FloatingWindow {
            visible: true
            title: "yacd Panel"
            implicitWidth: 320
            implicitHeight: 600
            minimumSize: Qt.size(320, 600)
            maximumSize: Qt.size(320, 600)
            color: "#1e1e2e"

            Component.onDestruction: root.panelWin = null

            QtObject {
                id: bridge
                WebChannel.id: "bridge"
                function openConnectionDetail(jsonData) {
                    var obj = JSON.parse(jsonData)
                    detailComponent.createObject(root, { "detailData": obj }).visible = true
                }
            }

            WebChannel { id: channel; registeredObjects: [bridge] }

            WebEngineView {
                id: webView
                anchors.fill: parent
                url: "http://127.0.0.1:19090"
                backgroundColor: "transparent"
                webChannel: channel
                settings.localStorageEnabled: true
                settings.javascriptEnabled: true

                onLoadingChanged: function(info) {
                    if (info.status === WebEngineView.LoadSucceededStatus) {
                        webView.runJavaScript(
                            "if(!window._qwcLoaded){window._qwcLoaded=true;" +
                            "var s=document.createElement('script');" +
                            "s.src='qrc:///qtwebchannel/qwebchannel.js';" +
                            "document.head.appendChild(s);}"
                        )
                    }
                }

                Keys.onPressed: function(event) {
                    if (event.key === Qt.Key_F5) { webView.reload(); event.accepted = true }
                }
            }
        }
    }

    Component {
        id: detailComponent
        FloatingWindow {
            id: detailWin; visible: false; title: "连接详情"
            implicitWidth: 360; implicitHeight: 420
            minimumSize: Qt.size(360, 420); maximumSize: Qt.size(360, 420); color: "#1e1e2e"
            property var detailData: ({})
            Rectangle {
                anchors.fill: parent; color: "#1e1e2e"
                Flickable {
                    anchors.fill: parent; anchors.margins: 14; contentHeight: col.height; clip: true
                    Column {
                        id: col; width: parent.width; spacing: 8
                        Text { text: "连接详情"; color: "#cdd6f4"; font.pixelSize: 15; font.bold: true }
                        Rectangle { width: parent.width; height: 1; color: "#313244" }
                        Repeater {
                            model: [{label:"Host",key:"host"},{label:"Sniff Host",key:"sniffHost"},{label:"Process",key:"process"},{label:"Destination",key:"destination"},{label:"Rule",key:"rule"},{label:"Chains",key:"chains"},{label:"Type",key:"type"},{label:"Source",key:"source"},{label:"Upload",key:"upload"},{label:"Download",key:"download"},{label:"Start Time",key:"startTime"}]
                            Column {
                                width: col.width; spacing: 2; topPadding: 2
                                Text { text: modelData.label; color: "#a6adc8"; font.pixelSize: 10; font.bold: true; font.capitalization: Font.AllUppercase; font.letterSpacing: 0.5 }
                                Rectangle {
                                    width: parent.width; height: valText.implicitHeight + 8; radius: 4; color: "#313244"
                                    Text { id: valText; anchors.fill: parent; anchors.margins: 4; text: detailData[modelData.key]||"–"; color: "#cdd6f4"; font.pixelSize: 11; font.family: "monospace"; wrapMode: Text.WrapAnywhere }
                                }
                            }
                        }
                    }
                }
                Rectangle {
                    anchors.top: parent.top; anchors.right: parent.right; anchors.margins: 10; width: 26; height: 26; radius: 6
                    color: closeMa.containsMouse ? "#f38ba8" : "#313244"
                    Text { anchors.centerIn: parent; text: "✕"; color: closeMa.containsMouse ? "#1e1e2e" : "#a6adc8"; font.pixelSize: 13 }
                    MouseArea { id: closeMa; anchors.fill: parent; hoverEnabled: true; onClicked: detailWin.visible = false }
                }
            }
            onVisibleChanged: if (!visible) destroy()
        }
    }
}
