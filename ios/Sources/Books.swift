import SwiftUI

struct Books:View {
    @EnvironmentObject var town:Town
    let library:Library
    let open:(Book)->Void
    var body:some View {
        ScrollView {
            LazyVGrid(columns:[GridItem(.adaptive(minimum:248,maximum:430),spacing:18)],spacing:20) {
                ForEach(library.books){ book in
                    Button {open(book)} label:{
                        VStack(alignment:.leading,spacing:0){
                            Art(book.cover)
                            HStack {
                                Text(book.title).font(.headline)
                                Spacer()
                                if let progress = town.profile.readings[book.id] {
                                    Text(progress.page == 3 ? "再读":"第\(progress.page+1)幕").font(.caption.bold())
                                }
                            }.padding(16)
                        }.background(Color.panel).clipShape(RoundedRectangle(cornerRadius:24))
                         .accessibilityElement(children:.ignore).accessibilityLabel(book.title)
                    }
                }
            }.padding(16)
        }
    }
}

struct Reader:View {
    @EnvironmentObject var town:Town
    @Environment(\.dismiss) var dismiss
    @Environment(\.accessibilityReduceMotion) var reduce
    let book:Book
    let library:Library
    let car:Car
    @State private var route:Branch?
    private var reading:Reading {town.profile.readings[book.id] ?? Reading()}
    private var frame:Frame {reading.frame(book)}
    private var text:String {
        if reading.ended(book), let branch = reading.branch(book) {return branch.ending}
        return frame.text
    }
    func move(_ change:(inout Reading)->Void){
        var next = reading
        change(&next)
        town.profile.readings[book.id] = next
        town.speak(next.narration(book))
    }
    var body:some View {
        NavigationStack {
            GeometryReader { box in
                let wide = box.size.width > 680 && box.size.width > box.size.height
                if wide {
                    HStack {
                        illustration.frame(width:box.size.width*0.52)
                        ScrollView {words.frame(minHeight:max(0,box.size.height-32))}
                    }.padding(.horizontal,14)
                } else {
                    ScrollView {VStack {illustration;words}.padding(14)}
                }
            }
            .navigationTitle(book.title+" · \(reading.page+1)/4").navigationBarTitleDisplayMode(.inline)
            .background(Color.paper.ignoresSafeArea())
            .toolbar {
                ToolbarItem(placement:.cancellationAction){Button("关闭"){dismiss()}}
                ToolbarItem(placement:.primaryAction){Narrate(clip:reading.narration(book),label:"重听这一幕")}
            }
        }
        .onAppear {town.speak(reading.narration(book))}
        .onDisappear {town.stop()}
        .fullScreenCover(item:$route,onDismiss:{ town.speak(reading.narration(book)) }) { branch in
            if let toy = library.toys.first(where:{$0.id == branch.activity}) {
                Playground(toy:toy,car:car,book:book,branch:branch) {
                    var next = reading
                    next.finish(branch)
                    town.profile.readings[book.id] = next
                }
            }
        }
    }
    private var illustration:some View {
        Art(frame.art).clipShape(RoundedRectangle(cornerRadius:26))
            .id(frame.art).transition(.opacity)
            .animation(reduce || town.profile.quietMotion ? nil:.easeOut(duration:0.18),value:frame.art)
    }
    private var words:some View {
        VStack(alignment:.leading,spacing:15) {
            Text(frame.title).font(.title2.bold()).foregroundStyle(Color.town)
            Text(text).font(.title3).lineSpacing(5).fixedSize(horizontal:false,vertical:true)
            if reading.page == 1 {
                ForEach(book.choices){ branch in
                    HStack {
                        Narrate(clip:"branch-"+book.id+"-"+branch.id,label:"听选项，"+branch.label)
                        Button { move{$0.choose(branch)} } label:{
                            HStack {
                                Art(branch.result.art).frame(width:68,height:54).clipShape(RoundedRectangle(cornerRadius:10))
                                Text(branch.label).font(.headline).multilineTextAlignment(.leading)
                                Spacer()
                                Image(systemName:"chevron.forward")
                            }.padding(7).background(Color.panel,in:RoundedRectangle(cornerRadius:16))
                        }
                    }
                }
            }
            HStack {
                if reading.page > 0 {
                    Button {move{$0.back()}} label:{
                        Image(systemName:"chevron.backward").frame(width:48,height:48)
                    }.accessibilityLabel("上一幕")
                }
                Spacer()
                switch reading.page {
                case 0:
                    Button {move{$0.page = 1}} label:{Label("下一幕",systemImage:"chevron.forward")}.buttonStyle(.borderedProminent)
                case 2:
                    if let branch = reading.branch(book) {
                        Button {town.stop();route = branch} label:{
                            Label(branch.playLabel,systemImage:"play.fill")
                        }.buttonStyle(.borderedProminent)
                    }
                case 3:
                    Button("再读一遍"){move{$0 = Reading()}}.buttonStyle(.bordered)
                    Button("回书架"){dismiss()}.buttonStyle(.borderedProminent)
                default:EmptyView()
                }
            }.controlSize(.large)
        }.padding(10)
    }
}
