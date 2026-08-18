var getMessage = function (name, defaultv) {
  return chrome.i18n.getMessage(name, defaultv);
};

chrome.runtime.sendMessage({ cmd: "ShowAppIcon" });

(function () {
  var current_style = null;
  var STYLE_TIGHT = 11;
  var STYLE_ORIG = 10;
  var playlist_left_old;
  var movie_player = null;
  var enable_tab_desc_menu = false;
  var enable_tab_meta_menu = true;
  var enable_tab_chat_menu = true;
  var mastheader = null;
  var commentsdiv = null;
  var sidebardiv = null;
  var recommendsdiv = null;
  var playlistdiv = null;
  var desdiv = null;
  var metadiv = null;
  var chatdiv = null;
  var playlistholder = $("#placeholder-playlist");
  var html5video = null;
  //var desdiv_selecotr             = '#primary-inner>#info';
  var YOUTUBE_VERSION = "3";
  var columnSecondary = null;
  var columnPrimary = null;
  var settingsDom = null;
  var isYoutube = true;
  var DEFAULT_TAB_META = "0";
  var DEFAULT_TAB_COMMENTS = "1";
  var DEFAULT_TAB_RELATED = "2";
  var DEFAULT_TAB_LIST = "3";
  var BUTTON_STYLE_GOOGLE = "0";
  var BUTTON_STYLE_YOU = "1";
  var button_style = localStorage.getItem("menu_btn_style") || "0";
  var lastProgressbarWidth = 0;
  var menu_titles = {
    comments: "Comments",
    related: "Related",
    meta: "Info",
    settings: "Settings",
    chat: "Chat",
  };
  var tab_divs = {};
  // function info(a){console.log(a);}
  function info(a) {}

  function load_ready() {
    return (
      movie_player != null &&
      commentsdiv != null &&
      desdiv != null &&
      commentsdiv.length > 0 &&
      desdiv.length > 0
    );
  }
  function ismaxwindow() {
    return screen.availWidth - window.innerWidth === 0;
  }
  function initAnchorsYoutube() {
    isYoutube = true;
    movie_player = $("#movie_player");
    html5video = movie_player.find("video")[0];
    if (undefined == getVideoId()) return;
    if (YOUTUBE_VERSION == "3") {
      sidebardiv = $("#related");
      recommendsdiv = $("<div id='watch7-sidebar-contents'></div>");
      mastheader = $("#masthead");
      commentsdiv = $("#comments");
      let columns = $("#columns:first");
      columnPrimary = columns.find("#primary:first");
      columnSecondary = columns.find("#secondary:first");
      playlistdiv = columns.find("#playlist");
      chatdiv = columnSecondary.find("#chat-container");

      let _desdiv = columnPrimary.find("#below");
      let aa = _desdiv.find("#top-row:first");
      let bb = _desdiv.find("#bottom-row:first");
      desdiv = aa;
      metadiv = bb;

      if (0) {
        let cc = _desdiv.find("#info:first");
        let dd = _desdiv.find("#meta:first");
        desdiv = cc;
        metadiv = dd;
      }

      var l = desdiv.text().trim();
      if (l.length < 10) {
        desdiv = null;
        metadiv = null;
      }
    }

    if (YOUTUBE_VERSION == "2") {
      sidebardiv = $("#related");
      recommendsdiv = $("<div id='watch7-sidebar-contents'></div>");
      mastheader = $("#masthead");
      commentsdiv = $("#comments");
      playlistdiv = $("#playlist");
      desdiv = $("#main").find("#info");
      metadiv = $("#main").find("#meta");
      desdiv = columnPrimary.find("ytd-watch-metadata");
    }
    if (YOUTUBE_VERSION == "1") {
      sidebardiv = $("#related");
      recommendsdiv = $("<div id='watch7-sidebar-contents'></div>");
      mastheader = $("#masthead-positioner");
      commentsdiv = $("#comments");
      playlistdiv = $("#playlist");
      desdiv = $("#info");
      metadiv = $("#main").find("#meta");
      desdiv = columnPrimary.find("ytd-watch-metadata");
    }
    if (YOUTUBE_VERSION == "0") {
      mastheader = $("#masthead-positioner");
      commentsdiv = $("#watch-discussion");
      sidebardiv = $("#watch7-sidebar");
      recommendsdiv = $("#watch7-sidebar-contents");
      playlistdiv = $("#player-playlist");
      desdiv = $("#action-panel-details");
      metadiv = $("#watch7-content");
      desdiv = columnPrimary.find("ytd-watch-metadata");
    }
  }

  function initAnchors() {
    if (load_ready()) return;
    initAnchorsYoutube();
  }

  initAnchors();

  function enableWindowScrollY() {
    $("body").css("overflow-y", "");
  }
  function disableWindowScrollY() {
    $("body").css("overflow-y", "hidden");
  }
  var initCount = 0;
  var updateMenu = null;
  function tightStyle() {
    if (undefined == getVideoId()) return;
    initCount++;
    var cur_tab = localStorage.getItem("default_tab");
    $("#footer-container").css("display", "none");
    var comments_menu = $("#comments_menu");
    disableWindowScrollY();
    $("body").addClass("ystyle-active");
    // Force #secondary visible as flex column (CSS order:-1 on #related keeps menu bar at top)
    if (columnSecondary && columnSecondary.length > 0) {
      columnSecondary.css("display", "block");
    }
    if (comments_menu.length > 0) {
      return;
    }

    initAnchors();

    if (!load_ready() && initCount < 5) {
      setTimeout(tightStyle, 1000);
      return;
    }
    initCount = 0;

    if (YOUTUBE_VERSION != "0") {
      sidebardiv.children().each(function () {
        var that = $(this);
        that.detach().appendTo(recommendsdiv);
      });
      recommendsdiv.appendTo(sidebardiv);
    }

    playlistdiv.hide();

    /*
   // playlistdiv = playlistdiv.clone();
   if (playlistholder.hasClass('player-height') && playlistdiv.length == 0)
   {
      //   setTimeout(tightStyle, 10000);
      //   return;
   }
   else
   {
   }

   playlistholder.removeClass('player-height');
   playlistholder.css('margin-bottom', '0px');
    */
    var menu = $(
      '<div id="youtubestyle_menu_bar" class="ystyle-menu ystyle-theme-a000 title style-cope yt-simple-endpoint flex"></div>',
    );
    sidebardiv.prepend(menu);
    $("<br>").insertAfter(menu);

    updateMenu = function () {
      // 1. Show/Hide Chat and List Divs
      if (chatdiv.children().length > 1) {
        menu.find("#chat_menu").parent().parent().css("display", "");
      } else {
        menu.find("#chat_menu").parent().parent().css("display", "none");
      }
      
      if (playlistdiv.find("#items").children().length > 0) {
        menu.find("#list_menu").parent().parent().css("display", "");
      } else {
        menu.find("#list_menu").parent().parent().css("display", "none");
      }

      // 2. Dynamic Segmented Button Logic
      if (button_style == BUTTON_STYLE_GOOGLE) {
        // Fetch only the tabs that are currently visible on the screen
        var visibleItems = menu.find(".ys_menu").filter(function() {
            return $(this).css("display") !== "none";
        }).get();

        // Reset all native classes and border overrides to calculate cleanly
        menu.find(".menutxt")
            .removeClass("ytSpecButtonShapeNextSegmentedStart ytSpecButtonShapeNextSegmentedEnd")
            .css({
                "border-top-left-radius": "",
                "border-bottom-left-radius": "",
                "border-top-right-radius": "",
                "border-bottom-right-radius": ""
            });

        if (visibleItems.length > 0) {
            // Apply your suggested logic: all visible buttons EXCEPT the last get 'SegmentedStart'
            for (var i = 0; i < visibleItems.length - 1; i++) {
                var $menutxt = $(visibleItems[i]).find(".menutxt");
                $menutxt.addClass("ytSpecButtonShapeNextSegmentedStart");

                // Flatten the left side of middle buttons for a seamless connection.
                // (Because 'SegmentedStart' natively rounds the left corners)
                if (i > 0) {
                    $menutxt.css({
                        "border-top-left-radius": "0",
                        "border-bottom-left-radius": "0"
                    });
                }
            }

            // The last visible button always gets 'SegmentedEnd'
            var $lastTxt = $(visibleItems[visibleItems.length - 1]).find(".menutxt");
            $lastTxt.addClass("ytSpecButtonShapeNextSegmentedEnd");
            
            // If it's not the ONLY button, flatten its left side to connect cleanly to the stroke
            if (visibleItems.length > 1) {
                 $lastTxt.css({
                    "border-top-left-radius": "0",
                    "border-bottom-left-radius": "0"
                });
            }
        }
      }
    };

    var showOnly = function (menuid) {
      // the menuid is target div's id
      sidebardiv.children().each(function () {
        var that = $(this);
        if (!that.hasClass("ystyle_tab")) return;
        if (this.id == menuid) {
          if ("hidden" != that.css("overflow-x")) {
            that.css("overflow-x", "hidden");
          }
          that.show();
        } else {
          that.hide();
        }
      });

      Object.entries(tab_divs).forEach(function ([key, tabdiv]) {
        let thediv = tabdiv.div;
        if (thediv[0].id == menuid) {

          // === LAYER FIX: Seamless Visual Projection Layer for Chat ===
          if (key === "chat_menu") {
            columnSecondary.css("position", "relative");

            var menuHeight = $("#youtubestyle_menu_bar").outerHeight() || 45;

            // Apply priority overrides to completely neutralize container lines/shadows
            thediv.each(function() {
              this.style.setProperty("position", "absolute", "important");
              
              // Add 5px offset to push it down from the menu bar
              this.style.setProperty("top", (menuHeight + 20) + "px", "important");
              
              // Shift 5px from the left edge
              this.style.setProperty("left", "5px", "important");
              
              // Reduce width by 10px total to accommodate 5px left margin + 5px right margin
              this.style.setProperty("width", "calc(100% - 10px)", "important");
              
              // Reduce height by 10px total to accommodate 5px top margin + 5px bottom margin
              this.style.setProperty("height", (sidebarHeight - 10) + "px", "important");
              
              this.style.setProperty("z-index", "9999", "important");
              this.style.setProperty("background", "var(--yt-spec-base-background, var(--yt-spec-general-background, #0f0f0f))", "important");
              this.style.setProperty("border", "none", "important");
              this.style.setProperty("box-shadow", "none", "important");
              this.style.setProperty("outline", "none", "important");
              this.style.setProperty("margin", "0px", "important"); // Keep at 0px to prevent layout distortion on absolute properties
              this.style.setProperty("padding", "0px", "important");
              this.style.setProperty("display", "block", "important");
              
              // Match YouTube's native modern sidebar panel rounding
              this.style.setProperty("border-radius", "12px", "important");
              this.style.setProperty("overflow", "hidden", "important");
            });

            thediv.show().removeAttr("hidden").removeAttr("collapsed");

            // Native configuration for structural inner components
            thediv.find("iframe, #chatframe, ytd-live-chat-frame, #framework-container").each(function() {
              this.style.setProperty("width", "100%", "important");
              this.style.setProperty("height", "100%", "important");
              this.style.setProperty("margin", "0px", "important");
              this.style.setProperty("padding", "0px", "important");
              this.style.setProperty("display", "block", "important");
              
              // REMOVED: border, box-shadow, outline, and border-radius lines 
              // are gone here to let YouTube render its own native internal styles safely.
            });
          } else {
            thediv.detach().appendTo(sidebardiv);
            thediv.show();
          }

        } else {

          // === LAYER RESET: Revert properties cleanly when leaving Chat tab ===
          if (key === "chat_menu") {
            thediv.hide();
            thediv.each(function() {
              this.style.setProperty("position", "");
              this.style.setProperty("top", "");
              this.style.setProperty("left", "");
              this.style.setProperty("width", "");
              this.style.setProperty("height", "");
              this.style.setProperty("z-index", "");
              this.style.setProperty("background", "");
              this.style.setProperty("border", "");
              this.style.setProperty("box-shadow", "");
              this.style.setProperty("outline", "");
              this.style.setProperty("margin", "");
              this.style.setProperty("padding", "");
              this.style.setProperty("border-radius", "");
              this.style.setProperty("overflow", "");
            });
          } else {
            thediv.hide();
            thediv.detach().insertBefore(tabdiv.placeholder);
          }

        }
      });
      cur_tab = menuid;

      updateMenu();
    };

    var tablizeDiv = function (thediv, placeholder, menuid, menutitle) {
      if (placeholder != undefined) {
        placeholder.insertBefore(thediv);
      }
      if (menuid == "meta_menu" || "chat_menu" == menuid || menuid == "list_menu") {
        tab_divs[menuid] = {
          div: thediv,
          placeholder: placeholder,
          menuid: menuid,
        };
      } else {
        thediv.detach().appendTo(sidebardiv);
      }
thediv.hide();
       thediv.addClass("ystyle_tab");
       let mymenu = $(
         `<div  class='ys_menu title nobr ${menuid}'><div class='nobr menutxt flex ${
           menuid
         }'><span href='javascript:;' id='${menuid}'>${menutitle}</span></div></div>`,
       );
       menu.append(mymenu);
      var the_menu = menu.find("#" + menuid);
      /*
      the_menu.click(function() {
         if (thediv.length == 0)
            return;
         showOnly(thediv.get(0).id);
         menu.find('.ys_menu').removeClass('focused');
         the_menu.parent().parent().addClass('focused');
      });
      */
      mymenu.click(function () {
        if (thediv.length == 0) return;
        showOnly(thediv.get(0).id);
        //menu.find('.ys_menu').removeClass('focused');
        //mymenu.addClass('focused');
        menu
          .find(".focused")
          .removeClass("focused")
          .find(".menutxt")
          .removeClass("ytSpecButtonShapeNextFilled")
          .addClass("ytSpecButtonShapeNextTonal");
        mymenu
          .addClass("focused")
          .find(".menutxt")
          .removeClass("ytSpecButtonShapeNextTonal")
          .addClass("ytSpecButtonShapeNextFilled");
        if (current_style === STYLE_TIGHT) {
          disableWindowScrollY();
        }
      });
    };

    var tablizeDivOptional = function (
      thediv_selector,
      placeholder,
      menuid,
      menutitle,
      storagekey,
      defaultvalue,
    ) {
      var thediv = $(thediv_selector);

      if (thediv.length == 0) {
        setTimeout(function () {
          tablizeDivOptional(
            thediv_selector,
            placeholder,
            menuid,
            menutitle,
            storagekey,
            defaultvalue,
          );
        }, 1000);
        return;
      }

      var enabled = localStorage.getItem(storagekey);
      if (enabled == null) {
        localStorage.setItem(storagekey, defaultvalue);
        enabled = defaultvalue;
      }

      if (placeholder != undefined) {
        placeholder.insertBefore(thediv);
      }
      var tabDiv_id = menuid + "_div";
      var tabDiv = $("<div id='" + tabDiv_id + "'><div>");
      //tabDiv.addClass('ystyle_tab');
      tabDiv.appendTo(sidebardiv);
      tabDiv.addClass("ystyle_tab");

      if (enabled == 1 || enabled == "1") {
        thediv.detach().appendTo(tabDiv);
        // thediv.addClass('ystyle_tab');
      }
      var mymenu = $(`
          <div  class="ys_menu title nobr ">
              <div class="menutxt nobr flex">
                <span href="javascript:;" id="${menuid}">${menutitle} </span>
              <div  class="close rbutton button" title="Restore ${menutitle}">X</div>
              <div class="open rotate90 rbutton button" title="Tablize ${menutitle}">&gt;&gt;</div> 
              <div class="reset hide"></div>
              </div>
          </div>
        `);
      menu.append(mymenu);
      var the_menu = menu.find("#" + menuid);
      var closebtn = the_menu.parent().parent().find(".close");
      var openbtn = the_menu.parent().parent().find(".open");
      var resetbtn = the_menu.parent().parent().find(".reset");

      /*
      the_menu.click(function() {
         showOnly(tabDiv.get(0).id);
         menu.find('.ys_menu').removeClass('focused');
         the_menu.parent().parent().addClass('focused');
      });
      */
      mymenu.click(function () {
        showOnly(tabDiv.get(0).id);
        menu
          .find(".focused")
          .removeClass("focused")
          .find(".menutxt")
          .removeClass("ytSpecButtonShapeNextFilled")
          .addClass("ytSpecButtonShapeNextTonal");
        mymenu
          .addClass("focused")
          .find(".menutxt")
          .removeClass("ytSpecButtonShapeNextTonal")
          .addClass("ytSpecButtonShapeNextFilled");
      });

      if (!(enabled == 1 || enabled == "1")) {
        closebtn.hide();
      } else {
        openbtn.hide();
      }
      closebtn.click(function () {
        localStorage.setItem(storagekey, 0);
        enabled = 0;
        closebtn.hide();
        openbtn.show();
        thediv.detach().insertAfter(placeholder);
      });
      openbtn.click(function () {
        localStorage.setItem(storagekey, 1);
        enabled = 1;
        closebtn.show();
        openbtn.hide();
        //the_menu.click();
        thediv.detach().appendTo(tabDiv);
        thediv.show();
      });
    };

    // tablizeDiv(metadiv, $("<div id='introduction_holder_old'></div>"), "intro_menu", "Introduction");

    // tablize desc
    if (enable_tab_desc_menu) {
      tablizeDivOptional(
        desdiv,
        $("<div id='desciption_holder_old'></div>"),
        "des_menu",
        "Info",
        "enable_tab_desc_key",
        0,
      );
    }
    if (enable_tab_meta_menu) {
      tablizeDiv(
        metadiv,
        $("<div id='meta_holder_old'></div>"),
        "meta_menu",
        menu_titles.meta,
        "enable_tab_meta_key",
        0,
      );
      
      // 1. Target the outer container wrapper so the click registers anywhere on the button
      menu.find("div.ys_menu.meta_menu").click(function () {
        // 2. Use a short timeout to let the tab finish transitioning/rendering
        setTimeout(function () {
          // 3. Fallbacks for modern YouTube description expanders across layout variations
          let myexpand = metadiv.find("#expand, #expand-button, ytd-text-inline-expander[collapsed], #description-inline-expander[collapsed]");
          
          if (myexpand.length > 0) {
            myexpand.css("right", 0);
            // 4. Trigger native element click rather than jQuery click for framework safety
            myexpand.each(function() {
              if (typeof this.click === 'function') {
                this.click();
              }
            });
          }
        }, 50);
      });

      metadiv.append(
        columnPrimary
          .find("#below")
          .find("div#contents.style-scope.ytd-rich-metadata-row-renderer"),
      );
    }

    // tablize comments
    tablizeDiv(
      commentsdiv,
      $(
        "<div id='comments_holder_old' class='action-panel-content yt-uix-expander yt-uix-expander-collapsed yt-card yt-card-has-padding'>" +
          "</div>",
      ),
      "comments_menu",
      menu_titles.comments,
      "enable_tab_commetns_key",
      1,
    );
    commentsdiv.removeClass("ytd-watch");

    // tablize related
    tablizeDiv(recommendsdiv, undefined, "recommend_menu", menu_titles.related);

    // tablize list_menu
    //menu.append('<div class=\'ys_menu nobr\'><span href=\'javascript:;\' id=\'list_menu\'>List</span></div>');

    if (enable_tab_chat_menu) {
      tablizeDiv(
        chatdiv,
        $("<div id='chat_holder_old'></div>"),
        "chat_menu",
        menu_titles.chat,
        "enable_tab_chat_key",
        0,
      );
      // Auto-open on tab click
      menu.find("div.ys_menu.chat_menu").click(function () {
        if (typeof window.autoExpandChatElement === 'function') window.autoExpandChatElement();
      });
    }

      // Robust helper to automatically force YouTube's native Live Chat open
      window.autoExpandChatElement = function() {
        setTimeout(function () {
          let liveChatFrame = $("ytd-live-chat-frame, #chat-container");
          if (liveChatFrame.length > 0) {
            // 1. Check if the outer frame is collapsed
            let isCollapsed = liveChatFrame.attr("collapsed") !== undefined || liveChatFrame.hasClass("collapsed");
            
            // 2. Check if the inner chat iframe is actually visible on screen
            let chatIframe = liveChatFrame.find("iframe#chatframe, iframe");
            let isIframeVisible = false;
            if (chatIframe.length > 0) {
                let display = chatIframe.css("display");
                let visibility = chatIframe.css("visibility");
                let hiddenAttr = chatIframe.attr("hidden");
                if (display !== "none" && visibility !== "hidden" && hiddenAttr === undefined) {
                    if (chatIframe.width() > 50 && chatIframe.height() > 50) {
                        isIframeVisible = true;
                    }
                }
            }

            // 3. Check the toggle button's state and text
            let toggleBtn = liveChatFrame.find("#show-hide-button button, #show-hide-button ytd-toggle-button-renderer button").first();
            let isBtnExpanded = false;
            if (toggleBtn.length > 0) {
                let aria = toggleBtn.attr("aria-expanded");
                if (aria === "true") {
                    isBtnExpanded = true;
                } else {
                    // Fallback: Check if the button text implies it's already open (e.g., "Hide chat")
                    let txt = (toggleBtn.text() || "").toLowerCase();
                    if (txt.includes("hide") || txt.includes("ocultar") || txt.includes("masquer") || txt.includes("ausblenden") || txt.includes("nascondi")) {
                        isBtnExpanded = true;
                    }
                }
            }

            // === CORE FIX: If the chat is clearly already open, DO NOTHING ===
            // This prevents the bug where clicking an already-open chat toggles it closed.
            if (!isCollapsed && (isIframeVisible || isBtnExpanded)) {
                return; 
            }

            // 4. If we reach here, the chat is closed. Force it open.
            if (isCollapsed) {
              liveChatFrame.removeAttr("collapsed").removeClass("collapsed");
            }
            
            if (toggleBtn.length > 0 && !isBtnExpanded) {
                if (typeof toggleBtn[0].click === 'function') {
                    toggleBtn[0].click();
                }
            } else if (!isBtnExpanded) {
                // Fallback for older/different layout structures
                let showChatBtn = liveChatFrame.find("#show-hide-button ytd-toggle-button-renderer, button:contains('Show chat')");
                if (showChatBtn.length > 0) {
                  showChatBtn.each(function() {
                    if (this.getAttribute("aria-expanded") !== "true") {
                      if (typeof this.click === 'function') {
                        this.click();
                      }
                    }
                  });
                }
            }
          }
        }, 500); // 500ms allows the frame and video stream to fully switch over
      };

    if (playlistdiv.length == 1) {
      //playlistdiv.detach().appendTo(sidebardiv);
      //playlistdiv.hide();
      //playlistdiv.css('min-width', '0px');
      //playlistdiv.find('#watch-appbar-playlist').css('left', '10px');

      tablizeDiv(
        playlistdiv,
        $("<div id='playlist_holder_old'></div>"),
        "list_menu",
        "List",
        "enable_tab_list_key",
        0,
      );
      
// --- AUTO-OPEN PLAYLIST ON TAB BUTTON CLICK ---
      $("#youtubestyle_menu_bar").find("div.ys_menu.list_menu").click(function () {
          autoExpandPlaylistElement();
      });
    }

        // Define a robust element query helper that grabs the raw DOM node directly
    window.autoExpandPlaylistElement = function() {
      setTimeout(function () {
        // Query the live DOM dynamically rather than relying on cached selectors
        let livePlaylist = $("#columns #playlist, ytd-playlist-panel-renderer");
        if (livePlaylist.length > 0) {
          // Remove collapsed attributes enforced by YouTube layout structures
          if (livePlaylist.attr("collapsed") !== undefined || livePlaylist.hasClass("collapsed")) {
            livePlaylist.removeAttr("collapsed").removeClass("collapsed");
          }
          
          // Locate internal collapse toggles or expand chevron buttons inside the wrapper
          let expandBtn = livePlaylist.find("#playlist-action-menu ytd-toggle-button-renderer, button[aria-expanded='false'], #expand-button");
          if (expandBtn.length > 0) {
            expandBtn.each(function() {
              if (typeof this.click === 'function') {
                this.click();
              }
            });
          }
        }
      }, 350); // Small interval allows the framework to update elements safely
    };

    //menu.append('<div>&nbsp;</div>');
    menu.find("#comments_menu").click(function () {
      let cms = commentsdiv.find("#comment").length;
      if (cms == 0) {
        window.scrollTo(
          0,
          document.body.scrollHeight || document.documentElement.scrollHeight,
        );
        setTimeout(function () {
          window.scrollTo(0, 0);
        }, 10);
      }
    });

    recommendsdiv.addClass("ystyle_tab");
    playlistdiv.addClass("ystyle_tab");

    var sidebarHeight = window.innerHeight - 80;
    if (mastheader.length > 0) {
      let pad = columnSecondary.innerHeight() - columnSecondary.height();
      sidebarHeight = window.innerHeight - mastheader.height() - 140 - pad;
    }
     // === STABLE SIDEBAR WIDTH: capture once, keep it fixed ===
    if (columnSecondary && columnSecondary.length > 0) {
      if (!window.ystyleSidebarWidth) {
        window.ystyleSidebarWidth = Math.round(columnSecondary[0].getBoundingClientRect().width);
      }
      columnSecondary.css("width", window.ystyleSidebarWidth + "px");
      columnSecondary.css("min-width", window.ystyleSidebarWidth + "px");
      columnSecondary.css("max-width", window.ystyleSidebarWidth + "px");
    }
if (button_style == BUTTON_STYLE_GOOGLE) {
       menu
         .find(".menutxt")
         .removeClass("flex")
         .addClass(
           "ytSpecButtonShapeNextHost ytSpecButtonShapeNextTonal ytSpecButtonShapeNextMono ytSpecButtonShapeNextSizeM",
         );
       
       // Apply segmented button classes: first button gets SegmentedStart, last gets SegmentedEnd
       var menuItems = menu.find(".ys_menu").get();
       if (menuItems.length > 0) {
         $(menuItems[0]).find(".menutxt").addClass("ytSpecButtonShapeNextSegmentedStart");
         $(menuItems[menuItems.length - 1]).find(".menutxt").addClass("ytSpecButtonShapeNextSegmentedEnd");
         
         // Middle buttons get no border radius (seamless connection)
         for (var i = 1; i < menuItems.length - 1; i++) {
           $(menuItems[i]).find(".menutxt").addClass("middle-button");
         }
       }
     } else {
       menu.find(".ys_menu").addClass("btnstyle_a");
     }
    /*
            sidebardiv.css('height', sidebarHeight);
            sidebardiv.css('overflow-y', 'scroll');
            sidebardiv.scroll(function(){
                            window.scrollBy(0,1);
                            window.scrollBy(0,-1);
            });
    */

    playlistdiv.css("--ytd-watch-flexy-panel-max-height", sidebarHeight);
    sidebardiv.children().each(function (index) {
      if (index == 0) return;
      var I = $(this);
      I.css("height", sidebarHeight);
      I.css("overflow-y", "auto");
    });
    Object.entries(tab_divs).forEach(function ([key, tabdiv]) {
      // tab_divs[menuid] = { 'div':thediv, "placeholder":placeholder, 'menuid':menuid} // this menuid is not that menuid
      var I = tabdiv.div;
      I.css("height", sidebarHeight);
      I.css("overflow-y", "auto");
    });

    // Recalculate sidebar height on window resize so the panel stays correctly sized
    $(window).off("resize.ystyle").on("resize.ystyle", function () {
      if (current_style !== STYLE_TIGHT) return;
      
      disableWindowScrollY();

      var newHeight = window.innerHeight - 80;
      if (mastheader && mastheader.length > 0) {
        var pad = columnSecondary.innerHeight() - columnSecondary.height();
        newHeight = window.innerHeight - mastheader.height() - 140 - pad;
      }
      // Update sidebar children heights
      sidebardiv.children().each(function (index) {
        if (index === 0) return;
        $(this).css("height", newHeight);
      });
      Object.entries(tab_divs).forEach(function ([key, tabdiv]) {
        tabdiv.div.css("height", newHeight);
      });
      playlistdiv.css("--ytd-watch-flexy-panel-max-height", newHeight);
    });

    $(document).off("fullscreenchange.ystyle webkitfullscreenchange.ystyle mozfullscreenchange.ystyle MSFullscreenChange.ystyle")
               .on("fullscreenchange.ystyle webkitfullscreenchange.ystyle mozfullscreenchange.ystyle MSFullscreenChange.ystyle", function () {
                   if (current_style === STYLE_TIGHT) {
                    // Delay slightly to ensure this runs AFTER YouTube's internal DOM updates
                    setTimeout(function () {
                      disableWindowScrollY();
                      // === FIX: restore stable sidebar width + panel heights after fullscreen ===
                      if (window.ystyleSidebarWidth && columnSecondary && columnSecondary.length > 0) {
                        columnSecondary.css("width", window.ystyleSidebarWidth + "px");
                        columnSecondary.css("min-width", window.ystyleSidebarWidth + "px");
                        columnSecondary.css("max-width", window.ystyleSidebarWidth + "px");
                      }
                      $(window).trigger("resize.ystyle");
                    }, 250);
                }
               });

    $("video.video-stream.html5-main-video").each(function () {
      $(this).one("play", function () {
        var menu = $("#comments_menu");
        if (menu.length == 0) {
          if (current_style == STYLE_TIGHT) {
            tightStyle();
          }
        }
      });
    });

    current_style = STYLE_TIGHT;
    if (cur_tab == null) {
      $("#recommend_menu").click();
    }
    if (cur_tab == "watch-discussion" || cur_tab == DEFAULT_TAB_COMMENTS) {
      $("#comments_menu").click();
    } else if (
      cur_tab == "watch7-sidebar-content" ||
      cur_tab == DEFAULT_TAB_RELATED
    ) {
      $("#recommend_menu").click();
    } else if (cur_tab == "action-panel-details") {
      $("#des_menu").click();
    } else if (cur_tab == "player-playlist" || cur_tab == DEFAULT_TAB_LIST) {
      $("#list_menu").click();
    } else if (cur_tab == DEFAULT_TAB_META) {
      $("#meta_menu").click();
    }

    function createSettingsUI() {
      if (true) {
        var defaulttabDom = $(`
	    <div id='ystyle_defaulttab' class="setting_item style-scope yt-simple-endpoint ">
	    <div>Default tab of the right side bar</div>
	    <input type='radio' class='ystyle_default_tab' name='ystyle_default_tab' id='ystyle_default_tab_meta' value='0'> <label for='ystyle_default_tab_meta'>Info</label>
	    <br>
	    <input type='radio' class='ystyle_default_tab' name='ystyle_default_tab' id='ystyle_default_tab_comments' value='1'> <label for='ystyle_default_tab_comments'>Comments</label>
	    <br>
	    <input type='radio' class='ystyle_default_tab' name='ystyle_default_tab' id='ystle_default_tab_related' value='2' checked> <label for='ystle_default_tab_related'>Related</label>
	    <br>
	    <input type='radio' class='ystyle_default_tab' name='ystyle_default_tab' id='ystle_default_tab_list' value='3'> <label for='ystle_default_tab_list'>List</label>
	    </div>
	    `);
        settingsDom.append(defaulttabDom);
        defaulttabDom.find("input.ystyle_default_tab").change(function () {
          let value = this.value;
          localStorage.setItem("default_tab", value);
        });
        default_tab = localStorage.getItem("default_tab");
        if (default_tab == "0") {
          defaulttabDom.find("input#ystyle_default_tab_comments").click();
        } else if (default_tab == "1") {
        } else if (default_tab == "2") {
          defaulttabDom.find("input#ystyle_default_tab_list").click();
        } else if (default_tab == "3") {
          defaulttabDom.find("input#ystyle_default_tab_meta").click();
        }
      }

      if (true) {
        var btnStyleDom = $(`
	    <div id='ystyle_btn_style' class="setting_item style-scope yt-simple-endpoint ">
	    <div>Button Style(refresh this page to take effect when changing style)</div>
	    <input type='radio' class='ystyle_btn_style' name='ystyle_btn_style' id='ystyle_btn_style_google' value='0' checked> <label for='ystyle_btn_style_google'>google</label>
	    <br>
	    <input type='radio' class='ystyle_btn_style' name='ystyle_btn_style' id='ystyle_btn_style_you' value='1'> <label for='ystyle_btn_style_you'>simple</label>
	    </div>
	    `);
        settingsDom.append(btnStyleDom);
        btnStyleDom.find("input.ystyle_btn_style").change(function () {
          let value = this.value;
          localStorage.setItem("menu_btn_style", value);
        });
        let btn_style = localStorage.getItem("menu_btn_style");
        if (btn_style == "0") {
          btnStyleDom.find("input#ystyle_btn_style_google").click();
        } else if (btn_style == "1") {
          btnStyleDom.find("input#ystyle_btn_style_you").click();
        }
      }

      if (true) {
        var ystyleThemeDom = $(`
            <div id='ystyle_theme' class="setting_item ">
            <div class="style-scope yt-simple-endpoint ">
            <div>Theme(under developing ....)</div>
            <input type='radio' class='ystyle_side_theme' name='ystyle_side_theme' id='ystle_side_theme_default' value=0 checked> <label for='ystle_side_theme_default'>Default</label>
            <br>
            <input type='radio' class='ystyle_side_theme' name='ystyle_side_theme' id='ystle_side_theme_spring' value='spring' disabled> <label for='ystle_side_theme_spring'>spring</label>
            <br>
            <input type='radio' class='ystyle_side_theme' name='ystyle_side_theme' id='ystle_side_theme_summer' value='summer' disabled> <label for='ystle_side_theme_summber'>summer</label>
            <br>
            </div>
            </div>
            `);
        settingsDom.append(ystyleThemeDom);
        ystyleThemeDom.find("input.ystyle_side_theme").change(function () {
          let value = this.value;
          if (value == 0) {
          } else if (value === "spring") {
          }
        });
      }
    }
  }

  // <video class="video-stream html5-main-video" style="width: 640px; height:
  // 360px; left: 0px; top: 0px; transform: none;"
  // src="blob:https%3A//www.youtube.com/a0841780-dd65-4825-bccf-46a921db42cc"></video>

  function recover() {
      enableWindowScrollY();
      $("body").removeClass("ystyle-active ystyle-tall-video");
      
      // === FIX 1: Stop the 1-second aspect ratio polling timer ===
      if (window.ystyleAspectInterval) {
          clearInterval(window.ystyleAspectInterval);
          window.ystyleAspectInterval = null;
      }
      
      // === FIX 2: Clear inline styles applied by v3 ===
      // (Checks both global and local scope just to be safe)
      if (typeof window.ystyleClearSize === 'function') {
          window.ystyleClearSize(); 
      } else if (typeof ystyleClearSize === 'function') {
          ystyleClearSize();
      }
      
      // Force YouTube to redraw player natively
      window.dispatchEvent(new Event('resize')); 
      
      // === FIX 3: Remove ALL extension event listeners ===
      $(window).off("resize.ystyle resize.ystyleAspect");
      $(document).off("fullscreenchange.ystyle webkitfullscreenchange.ystyle mozfullscreenchange.ystyle MSFullscreenChange.ystyle");

      // Restore YouTube's native responsive display on #secondary
      if (columnSecondary && columnSecondary.length > 0) {
        columnSecondary.css("display", "");
        columnSecondary.css("width", "");
        columnSecondary.css("min-width", "");
        columnSecondary.css("max-width", "");
      }
      window.ystyleSidebarWidth = null;
      
      $("#footer-container").css("display", "");
      var menu = $("#youtubestyle_menu_bar");
      var playlist_undersidebar = sidebardiv.find("#player-playlist");

      if (menu.length == 0) {
        return;
      }

      menu.remove();
      current_style = STYLE_ORIG;

      if (true) {
        $("#comments_holder_old").replaceWith(commentsdiv);
        commentsdiv.addClass("ytd-watch");
        commentsdiv.css("height", "");
        commentsdiv.css("overflow-y", "");
        commentsdiv.show();
      }

      var des_holder = $("#desciption_holder_old");
      if (des_holder.length > 0) {
        $("#desciption_holder_old").replaceWith(desdiv);
        desdiv.show();
      }

      var meta_holder = $("#meta_holder_old");
      if (meta_holder.length > 0) {
        $("#meta_holder_old").replaceWith(metadiv);
        metadiv.show();
      }

      if (playlistdiv.length == 1) {
        $("#playlist_holder_old").replaceWith(playlistdiv);
        playlistdiv.css("--ytd-watch-flexy-panel-max-height", "");
        playlistdiv.show();
      }

      if (true) {
        sidebardiv.children().each(function () {
          var that = $(this);
          that.detach();
        });
        recommendsdiv.children().each(function () {
          var that = $(this);
          that.detach().appendTo(sidebardiv);
        });
      }
      sidebardiv.css("height", "100%");
      sidebardiv.css("overflow-y", "");
  }

  function getVideoId() {
    var query = location.search
      .slice(1)
      .split("&")
      .map((p) => p.split("="))
      .reduce((obj, pair) => {
        const [key, value] = pair.map(decodeURIComponent);
        return { ...obj, [key]: value };
      }, {});
    var vid;
    if (query.hasOwnProperty("v")) {
      vid = query.v;
    }

    return vid;
  }
  var html5video = movie_player.find("video")[0];

  var looper = { startPos: 0, ednPos: -1 };
  var autoReplayListener = {
    status: 0,
    onend: function () {
      var vp = this;
      vp.currentTime = 0;
      vp.pause();
      vp.play();
    },
    onpause: function () {
      var vp = this;
      var ct = vp.currentTime;
      var tt = vp.duration;
      if (tt <= ct + 0.01) {
        vp.currentTime = 0;
        vp.pause();
        vp.play();
      }
    },
    onplay: function () {
      var vp = this;
      vp.loop = true;
    },
    start: function () {
      html5video.loop = true;
      html5video.addEventListener("ended", this.onend, false);
      html5video.addEventListener("pause", this.onpause);
      html5video.addEventListener("play", this.onplay);
      this.status = 1;
    },
    stop: function () {
      html5video.loop = false;
      html5video.removeEventListener("ended", this.onend, false);
      html5video.removeEventListener("pause", this.onpause, false);
      html5video.removeEventListener("play", this.onplay, false);
      this.status = 0;
    },
    toggle: function () {
      if (this.status === 0) {
        this.start();
      } else {
        this.stop();
      }
    },
  };

  var autoReplayWorker = {
    status: 0,
    autoReplyTimer: null,
    start: function () {
      // html5video.loop = true;
      //var movie_player    = $('#movie_player');
      this.autoReplyTimer = setInterval(function () {
        var ct = html5video.currentTime;
        var tt = html5video.duration;
        if (
          tt.toFixed() <= ct + 0.5 ||
          html5video.ended === true ||
          (looper.endPos > 0 && ct > looper.endPos) ||
          (looper.startPos > 0 && ct < looper.startPos)
        ) {
          html5video.currentTime = looper.startPos;
          html5video.pause();
          html5video.play();
        }
      }, 500);
      this.status = 1;
    },
    stop: function () {
      // html5video.loop = false;
      if (this.autoReplyTimer != null) {
        clearInterval(this.autoReplyTimer);
      }
      this.status = 0;
    },
    toggle: function () {
      if (this.status === 0) {
        this.start();
      } else {
        this.stop();
      }
    },
  };

  function removeLoopChooser() {
    $("#loop_left").remove();
    $("#loop_right").remove();
  }

  function reAddLoopChooser() {
    removeLoopChooser();
    addLoopChooser();
  }

  function addLoopChooser() {
    looper.startPos = 0;
    looper.endPos = -1;
    var chooserLeft = $("#loop_left");
    var chooserRight = $("#loop_right");
    var progressbar = null; // movie_player.find('.ytp-progress-bar')[0];
    var progressbarContainer = null;
    var fullScreenBtn = null;

    progressbar = movie_player.find(".ytp-progress-bar")[0];
    progressbarContainer = movie_player.find(".ytp-progress-bar-container");
    fullScreenBtn = movie_player.find(".ytp-fullscreen-button");

    var chooser = null;

    chooser = $(
      '<div id="loop_left" class="" style="display:none"></div>' +
        '<div id="loop_right" class="" style="display:none"></div>',
    );

    progressbarContainer.append(chooser);
    chooserLeft = progressbarContainer.find("#loop_left"); // $(chooser[0]); // chooser.find('#loop_left');
    chooserRight = progressbarContainer.find("#loop_right"); // $(chooser[1]); // chooser.find('#loop_right');
    chooserstyle = "b";
    chooserLeft.addClass("loop_left_" + chooserstyle);
    chooserRight.addClass("loop_right_" + chooserstyle);
    if (progressbar != undefined && "clientWidth" in progressbar) {
      chooserLeft.css("left", "0px");
      chooserRight.css("left", $(progressbar).width() + "px");
      lastProgressbarWidth = $(progressbar).width();
    }

    function addListeners() {
      if (chooserLeft.length > 0) {
        chooserLeft[0].addEventListener("mousedown", mouseDown, false);
      }
      if (chooserRight.length > 0) {
        chooserRight[0].addEventListener("mousedown", mouseDown, false);
      }
      window.addEventListener("mouseup", mouseUp, false);
    }
    addListeners();

    function relocatechooser() {
      setTimeout(function () {
        // relayout chooser
        var dur = html5video.duration;
        var totalW = progressbar.clientWidth;
        var newxL = (looper.startPos * totalW) / dur;
        var newxR =
          looper.endPos > 0 ? (looper.endPos * totalW) / dur - 8 : totalW - 8;
        chooserLeft.css("left", newxL + "px");
        chooserRight.css("left", newxR + "px");
      }, 500);
    }
    fullScreenBtn.click(relocatechooser);
    movie_player.find(".ytp-size-button").click(relocatechooser);

    var pX;
    var target;
    var leftX, rightX;
    var offsetX;

    function mouseUp(e) {
      window.removeEventListener("mousemove", divMove, true);
      var new_event = new MouseEvent("mouseout", e);
      if (progressbar) progressbar.dispatchEvent(new_event);
      event.stopPropagation();
    }

    function mouseDown(e) {
      window.addEventListener("mousemove", divMove, true);
      target = e.target;
      pX = e.clientX;
      leftX = parseFloat(chooserLeft.css("left"));
      rightX = parseFloat(chooserRight.css("left"));
      offsetX = e.pageX - $(target).offset().left;
      event.stopPropagation();
    }

    function postoTime(pos) {
      var totalwidth = progressbar.clientWidth;
      var totalduration = html5video.duration;
      var curTime = (pos * totalduration) / totalwidth;
      return curTime;
    }

    function divMove(e) {
      if (e.button == 3) {
        return;
      }
      if (e.target == progressbar) {
        return;
      }
      var div = target;
      var curX = parseFloat(div.style.left);
      if (isNaN(curX)) {
        curX = 0.0;
      }
      var eattr = {
        screenX: e.screenX,
        screenY: e.screenY,
        clientX: e.clientX - offsetX,
        clientY: e.clientY,
        ctrlKey: false,
        shiftKey: false,
        altKey: false,
        metaKey: false,
        button: 3,
        buttonid: 3,
        buttons: 0,
      };
      var new_event = new MouseEvent("mousemove", eattr);
      if (progressbar) progressbar.dispatchEvent(new_event);
      var new_over = new MouseEvent("mouseover", eattr);
      if (progressbar) progressbar.dispatchEvent(new_over);
      // div.style.left = (e.clientX ) + 'px';
      var nextX = curX + e.clientX - pX;
      // right must > left

      if (div == chooserLeft[0]) {
        if (nextX > rightX - 5 || nextX < 0) {
          return;
        }
        looper.startPos = postoTime(nextX);
      } else {
        if (nextX < leftX + 5 || nextX > progressbar.clientWidth) {
          return;
        }
        // update looper.endPos
        looper.endPos = postoTime(nextX);
      }
      div.style.left = nextX + "px";
      pX = e.clientX;
    }
  }

  function addLoopButton() {
    //var ret = addLoopChooser();
    //if (ret === false)
    //{
    //	setTimeout(addLoopButton, 1000);
    var playcontroldiv = movie_player.find(".ytp-left-controls");
    if (playcontroldiv.length == 0) {
      playcontroldiv = movie_player.find(".ytp-chrome-controls");
    }

    if (playcontroldiv.length == 0) {
      return;
    }

    var refBtn = movie_player.find(".ytp-play-button");
    var refSvg = refBtn.find("svg:first");
    
    // Get explicit dimensions or fallback to standard YouTube button sizes
    var btnW = refBtn.width() || 46;
    var btnH = refBtn.height() || 36;
    var svgW = refSvg.attr("width") || "36";
    var svgH = refSvg.attr("height") || "36";

    //movie_player = $('#movie_player');

    html5video = movie_player.find("video")[0];
    if (playcontroldiv.find("#autoloopone").length != 0) {
      return;
    }

    var svgOnHtml = '<svg id="svg_loop_on" width="100%" height="100%" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">' +
        " <defs>" +
        '  <path id="ytpaloop-10" d="M26.466,21.04 L30.966,16 L27.8,16 C26.873,11.435 22.841,8 18.001,8 C12.474,8 8,12.477 8,18 C8,23.523 12.474,28 18.001,28 C21.181,28 24.009,26.511 25.841,24.197 L24.005,22.361 C22.652,24.217 20.471,25.427 18.001,25.427 C13.899,25.427 10.569,22.101 10.569,18 C10.569,13.898 13.899,10.572 18.001,10.572 C21.407,10.572 24.268,12.871 25.142,16 L21.966,16 L26.466,21.04">' +
        " <animate></animate></path></defs>" +
        " <g>" +
        "  <title>Layer 1</title>" +
        '  <use xlink:href="#ytpaloop-10" class="ytp-svg-shadow" id="svg_2"/>' +
        '  <use xlink:href="#ytpaloop-10" class="ytp-svg-fill" id="svg_3"/>' +
        '  <text transform="rotate(-90.0,17.499988555908192,18.16667175292969)" font-style="italic" font-weight="bold" xml:space="preserve" text-anchor="middle" font-family="serif" font-size="14" id="svg_4" y="22.63334" x="17.79999" stroke-width="0" class="ytp-svg-fill hidden">8</text>' +
        " </g>" +
        " </svg>";

    // stroke="#ffffff"
    var svgOffHtml = '<svg id="svg_loop_off" width="100%" height="100%" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">' +
        " <defs>" +
        '  <path id="ytpaloop-10" d="M26.466,21.04 L30.966,16 L27.8,16 C26.873,11.435 22.841,8 18.001,8 C12.474,8 8,12.477 8,18 C8,23.523 12.474,28 18.001,28 C21.181,28 24.009,26.511 25.841,24.197 L24.005,22.361 C22.652,24.217 20.471,25.427 18.001,25.427 C13.899,25.427 10.569,22.101 10.569,18 C10.569,13.898 13.899,10.572 18.001,10.572 C21.407,10.572 24.268,12.871 25.142,16 L21.966,16 L26.466,21.04" fill="#cccccc" fill-opacity="0.5"> ' +
        " <animate></animate></path></defs>" +
        " <g>" +
        "  <title>Layer 1</title>" +
        '  <use xlink:href="#ytpaloop-10" class="ytp-svg-shadow" id="svg_2"/>' +
        '  <use xlink:href="#ytpaloop-10" class="ytp-svg-fill" id="svg_3"/>' +
        '  <text font-style="italic" font-weight="bold" xml:space="preserve" text-anchor="middle" font-family="serif" font-size="14" id="svg_4" y="22.63334" x="17.79999" stroke-width="0" class="ytp-svg-fill hidden" >0</text>' +
        " </g>" +
        " </svg>";

    /*
        ' <g> ' +
        '  <title>Layer 2</title>' +
        '  <rect transform="rotate(31.328693389892578 17.499988555908192,18.16667175292969) " id="svg_1" height="2.81155" width="28.10591" y="16.7609" x="3.44703" stroke-linecap="null" stroke-linejoin="null" stroke-width="0" fill="#ff0000"/>' +
        ' </g>' +
        */
    var autoloopBtn = $(
      '<button class="ytp-button" id="autoloopone"> </button>',
    );
    
    // Ensure button has physical dimensions to be clickable
    autoloopBtn.css({
        "width": btnW + "px",
        "height": btnH + "px",
        "vertical-align": refBtn.css("vertical-align") || "top",
        "margin-right": "10px"
    });

    autoloopBtn.click(function () {
      if ($("#loop_left").length == 0) {
        var ret = addLoopChooser();
      }

      var l = autoReplayWorker;
      var l2 = autoReplayListener;
      l.toggle();
      l2.toggle();
      let thisbtn = $(this);
      thisbtn.find("svg").remove();
      if (l.status === 0) {
        thisbtn.append(svgOffHtml);
        thisbtn[0].title = "Loop is Off";
        $("#loop_left").css("display", "none");
        $("#loop_right").css("display", "none");
      } else {
        if (movie_player.find("#loop_left").length == 0) {
          addLoopChooser();
        }
        thisbtn.append(svgOnHtml);
        thisbtn[0].title = "Loop is On";
        $("#loop_left").css("display", "");
        $("#loop_right").css("display", "");
      }
    });

    autoloopBtn.append(svgOffHtml);
    autoloopBtn.prependTo(playcontroldiv);
  }

  function getCurrentStyle() {
    if (current_style == null) {
      current_style = localStorage.getItem("style");
    }
    return current_style;
  }

  function setCurrentStyle(_style) {
    localStorage.setItem("style", _style);
    current_style = _style;
  }
 // === ASPECT RATIO DETECTION v4 (Safe for Window Resize) ===
  if (window.ystyleAspectInterval) clearInterval(window.ystyleAspectInterval);
  window.ystyleLastTall = null;

  function ystyleEnforceSize(ratio) {
    var maxH = Math.floor(window.innerHeight * 0.75); // 75% of screen height
    var primary = document.querySelector("#primary");
    var availW = primary ? primary.clientWidth : window.innerWidth;
    var w = Math.min(Math.floor(maxH * ratio), availW);
    var h = Math.floor(w / ratio);
    
    var layers = [
      document.querySelector("#player-container-outer"),
      document.querySelector("#player-container-inner"),
      document.querySelector("#player-container"),
      document.querySelector("#player-theater-container"),
      document.querySelector("ytd-player"),
      document.querySelector("ytd-player #container"),
      document.querySelector("#movie_player"),
    ];
    layers.forEach(function (el) {
      if (!el) return;
      el.style.setProperty("width", w + "px", "important");
      el.style.setProperty("height", h + "px", "important");
      el.style.setProperty("max-width", w + "px", "important");
      el.style.setProperty("max-height", h + "px", "important");
      el.style.setProperty("margin-left", "auto", "important");
      el.style.setProperty("margin-right", "auto", "important");
    });
    var vid = movie_player ? movie_player.find("video")[0] : null;
    if (vid) {
      vid.style.setProperty("width", w + "px", "important");
      vid.style.setProperty("height", h + "px", "important");
      vid.style.setProperty("object-fit", "contain", "important");
    }
  }

  function ystyleClearSize() {
    var props = ["width", "height", "max-width", "max-height", "margin-left", "margin-right", "object-fit"];
    [document.querySelector("#player-container-outer"),
      document.querySelector("#player-container-inner"),
      document.querySelector("#player-container"),
      document.querySelector("#player-theater-container"),
      document.querySelector("ytd-player"),
      document.querySelector("ytd-player #container"),
      document.querySelector("#movie_player"),
      movie_player ? movie_player.find("video")[0] : null].forEach(function (el) {
      if (!el) return;
      props.forEach(function (p) { el.style.removeProperty(p); });
    });
  }

  function ystyleApplyAspectRatio(isResizeEvent) {
    if (!document.body.classList.contains("ystyle-active")) return;
    var flexy = document.querySelector("ytd-watch-flexy");
    var vid = movie_player ? movie_player.find("video")[0] : null;
    if (!flexy || !vid || !vid.videoWidth || !vid.videoHeight) return;
    
    var ratio = vid.videoWidth / vid.videoHeight;
    var tall = ratio <= 1.4 && !flexy.hasAttribute("fullscreen");
    
    if (tall) {
      if (window.ystyleLastTall !== true) {
        window.ystyleLastTall = true;
        $("body").addClass("ystyle-tall-video");
      }
      // Recalculate dimensions based on new window size
      ystyleEnforceSize(ratio);
    } else if (window.ystyleLastTall !== false) {
      window.ystyleLastTall = false;
      $("body").removeClass("ystyle-tall-video");
      ystyleClearSize();
      // CRITICAL FIX: ONLY dispatch synthetic resize if this wasn't triggered BY a native resize event.
      // This prevents the infinite loop that causes the black screen/browser lag.
      if (!isResizeEvent) {
        window.dispatchEvent(new Event('resize'));
      }
    }
  }

  // Poll every 2 seconds to catch video changes safely
  window.ystyleAspectInterval = setInterval(function() {
      ystyleApplyAspectRatio(false);
  }, 2000);

  // Debounced window resize handler
  var ystyleResizeTimer;
  $(window).off("resize.ystyleAspect").on("resize.ystyleAspect", function () { 
    clearTimeout(ystyleResizeTimer);
    ystyleResizeTimer = setTimeout(function() {
        // Recalculate sizes for tall videos, but tell the function NOT to dispatch synthetic resize
        ystyleApplyAspectRatio(true); 
    }, 150);
  });

  var onTitleChange = function () {
    getCurrentStyle();
    if (current_style == STYLE_TIGHT) {
      tightStyle();
    }
    ystyleLastTall = null; 
    ystyleApplyAspectRatio();
    addLoopButton();
    if (updateMenu) {
      updateMenu();
    }
    // --- AUTO-OPEN HANDLERS ON VIDEO CHANGE ---
    let menuBar = $("#youtubestyle_menu_bar");
    
    // Check if the 'List' tab is focused
    if (menuBar.find(".list_menu").hasClass("focused")) {
      if (typeof window.autoExpandPlaylistElement === 'function') {
        window.autoExpandPlaylistElement();
      }
    }
    
    // Check if the 'Chat' tab is focused
    else if (menuBar.find(".chat_menu").hasClass("focused")) {
      if (typeof window.autoExpandChatElement === 'function') {
        window.autoExpandChatElement();
      }
    }
  };
  //$('title').bind('DOMSubtreeModified', onTitleChange);
  new MutationObserver(function (mutations) {
    onTitleChange();
  }).observe(document.querySelector("title"), {
    subtree: true,
    characterData: true,
    childList: true,
  });

  getCurrentStyle();
  if (current_style == STYLE_TIGHT) {
    setTimeout(tightStyle, 1000);
  }
  ystyleLastTall = null;
  ystyleApplyAspectRatio();
  addLoopButton();

  chrome.runtime.onMessage.addListener(function (msg, _, sendResponse) {
    if (msg.hasOwnProperty("cmd")) {
      if (msg.cmd === "style_tight") {
        setCurrentStyle(STYLE_TIGHT);
        tightStyle();
      } else if (msg.cmd === "style_recover") {
        setCurrentStyle(STYLE_ORIG);
        recover();
      } else if (msg.cmd === "getsid") {
        sendResponse({ 
            settings: {
                style: current_style,
                default_tab: localStorage.getItem("default_tab") || "2",
                menu_btn_style: localStorage.getItem("menu_btn_style") || "0"
            }
        });
      } else if (msg.cmd === "hashchange") {
        initAnchors();

        onTitleChange();
      }
      else if (msg.cmd === "update_setting") {
          localStorage.setItem(msg.key, msg.value);
          
          // Find the corresponding setting element in the on-page settings UI and trigger it
          let $selector = null;
          if (msg.key === "default_tab") {
              $selector = $(`#ystyle_defaulttab input[value="${msg.value}"]`);
          } else if (msg.key === "menu_btn_style") {
              $selector = $(`#ystyle_btn_style input[value="${msg.value}"]`);
          }
          
          if ($selector && $selector.length) {
              $selector.prop('checked', true).trigger('change');
          } else {
              // If the on-page UI is not present, the logic will be applied 
              // when tightStyle runs next time as it reads from localStorage.
          }
      }
    }
  });
})();
