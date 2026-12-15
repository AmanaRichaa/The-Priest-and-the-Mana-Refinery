/*:
 * @target MZ
 * @plugindesc v1.00 MP割合で状態異常を付与する管理プラグイン
 * @author kikihato
 * 
 * @help
 * Copyright (c) 2026 kikihato
 *
 * 本プラグインは、本作品専用です。
 * 無断転載、再配布、改変物の配布、他作品への流用を禁止します。
 *
 * このプラグイン単体での販売・譲渡を禁止します。
 *
 * 
 * ============================================================================
 * StateChanceManager.js
 * ============================================================================
 *
 * ■概要
 *
 * 変数146 … 判定タイプ
 * 変数147 … 対象アクターID
 *
 * 判定成功率
 *
 *      1 - (現在MP / 基準値)
 *
 * 例)
 *
 * base = 200
 *
 * MP200 → 0%
 * MP150 → 25%
 * MP100 → 50%
 * MP50  → 75%
 * MP0   →100%
 *
 * @command Execute
 * @text 状態異常判定実行
 * @desc MPを参照して状態異常付与判定を行います。
 *
 * ============================================================================
 */

(() => {

"use strict";

const pluginName =
    document.currentScript.src.match(/([^\/]+)\.js$/)[1];

PluginManager.registerCommand(pluginName,"Execute",() => {

    StateChanceManager.execute();

});

class StateChanceManager {

    //=========================================================
    // メイン処理
    //=========================================================
    static execute(){

        const actorId = $gameVariables.value(147);
        const type    = $gameVariables.value(146);

        const actor = $gameActors.actor(actorId);

        if(!actor){
            console.warn("StateChanceManager : Actor Not Found");
            return;
        }

        const setting = this.settings()[type];

        if(!setting){
            console.warn(
                "StateChanceManager : Setting Not Found : " + type
            );
            return;
        }

        //-----------------------------------------------------
        // 成功率
        //-----------------------------------------------------

        // 変数565に応じて、使用するbaseを選ぶ
        const value565 = Number($gameVariables.value(565));

        // 通常は既存のbaseを使用
        let base = setting.base;

        if (value565 === 1) {
            // 変数565が1
            if (setting.base1 !== undefined) {
                base = setting.base1;
            }
        } else if (value565 >= 2) {
            // 変数565が2以上
            if (setting.base2 !== undefined) {
                base = setting.base2;
            }
        }

        base = Number(base);

        // 不正な基準値による計算を防ぐ
        if (!Number.isFinite(base) || base <= 0) {
            console.warn(
                "StateChanceManager：baseには0より大きい数値を設定してください。",
                "敵管理番号:", type,
                "変数565:", value565,
                "base:", base
            );
            return;
        }

        let rate = 1 - actor.mp / base;

        rate = Math.max(0, Math.min(rate, 1));

        //-----------------------------------------------------
        // 成功判定
        //-----------------------------------------------------

        const success = Math.random() < rate;

        if(success){

            // 実際に個別判定を通過したステートの
            // アニメーション番号を受け取る
            const stateAnimations =
                this.applyStates(actor,setting);

            this.onSuccess(
                actor,
                setting,
                stateAnimations
            );

        }else{

            this.onFail(actor,setting);

        }        


    }
    
    //=========================================================
    // 設定
    //=========================================================

    static settings(){

        // 敵31：変数564が1以上なら変更後の設定を使用
        const enemy31Changed = Number($gameVariables.value(564)) >= 1;

        return {    


            //=================================================
            // 変数146 = 1
            //=================================================
            1:{

                // MP計算基準値
                // baseは、変数146全体に対する付与率の計算で使用。chanceは、そこから個別にステートの確立を示したもの
                base:1,

                // アニメ：36胸、37口、38キス、39手、40足、41尻、42香り、43魅了、44乳首
                // 成功時演出
                animationMode:"all",
                successAnimation:38,
                successSe:"",
                successCommonEvent:0,


                // 失敗時演出
                failAnimation:0,
                failSe:"",
                failCommonEvent:0,


                // 付与ステート
                states:[

                 
                    // 段階ステート
                    {
                        stage:[40,41,42],
                        chance:100
                    }

                ]

            },


            //=================================================
            // 変数146 = 2
            //=================================================
            2:{

                base:120,    // 変数565が0のとき
                base1:155,  // 変数565が1のとき
                base2:180,  // 変数565が2以上のとき

                // アニメ：36胸、37口、38キス、39手、40足、41尻、42香り、43魅了、44乳首
                // 成功時演出                
                animationMode:"state",
                successAnimation:17,
                successSe:"",
                successCommonEvent:0,


                failAnimation:0,
                failSe:"",
                failCommonEvent:0,


                states:[

                    {
                        stage:[28,29,30],
                        chance:100,
                        animation:36
                    },

                   {
                        stage:[46,47,48],
                        chance:80,
                        animation:42
                    }               


                ]

            },


            //=================================================
            // 変数146 = 3
            //=================================================
            3:{

                base:120,    // 変数565が0のとき
                base1:155,  // 変数565が1のとき
                base2:180,  // 変数565が2以上のとき       

                // アニメ：36胸、37口、38キス、39手、40足、41尻、42香り、43魅了、44乳首
                // 成功時演出 
                animationMode:"all",                
                successAnimation:39,
                successSe:"",
                successCommonEvent:0,


                failAnimation:0,
                failSe:"",
                failCommonEvent:0,


                states:[


                    {
                        stage:[37,38,39],
                        chance:100
                    }


                ]

            },

            //=================================================
            // 変数146 = 4
            //=================================================
            4:{

                base:150,
                base1:192,  // 変数565が1のとき
                base2:225,  // 変数565が2以上のとき


                // アニメ：36胸、37口、38キス、39手、40足、41尻、42香り、43魅了、44乳首
                // 成功時演出 
                animationMode:"all",                
                successAnimation:41,
                successSe:"",
                successCommonEvent:0,


                failAnimation:0,
                failSe:"",
                failCommonEvent:0,


                states:[


                    {
                        stage:[31,32,33],
                        chance:100
                    }


                ]

            },  
            
            //=================================================
            // 変数146 = 5
            //=================================================
            5:{

                base:150,
                base1:192,  // 変数565が1のとき
                base2:225,  // 変数565が2以上のとき


                // アニメ：36胸、37口、38キス、39手、40足、41尻、42香り、43魅了、44乳首
                // 成功時演出 
                animationMode:"state",                
                successAnimation:39,
                successSe:"",
                successCommonEvent:0,


                failAnimation:0,
                failSe:"",
                failCommonEvent:0,


                states:[


                    {
                        stage:[28,29,30],
                        chance:100,
                        animation:36                        
                    },

                    {
                        stage:[43,44,45],
                        chance:80,
                        animation:43                        
                    },
                    
                    {
                        stage:[49,50,51],
                        chance:70,
                        animation:44                        
                    }                    

                ]

            },            

            //=================================================
            // 変数146 = 8
            //=================================================
            8:{

                base:290,
                base1:321,  // 変数565が1のとき
                base2:375,  // 変数565が2以上のとき                

                // アニメ：胸36[28,29,30]、口37[25,26,27]、キス38[40,41,42]、
                // 手39[37,38,39]、足40[34,35,36]、尻41[31,32,33]、
                // 香り42[46,47,48]、魅了43[43,44,45]、乳首44[49,50,51]
                // 成功時演出 
                animationMode:"state",                
                successAnimation:39,
                successSe:"",
                successCommonEvent:0,


                failAnimation:0,
                failSe:"",
                failCommonEvent:0,


                states:[               


                    {
                        stage:[28,29,30],
                        chance:100,
                        animation:36                        
                    },  

                    {
                        stage:[25,26,27],
                        chance:50,
                        animation:37                        
                    },                      
                    
                    {
                        stage:[49,50,51],
                        chance:70,
                        animation:44                       
                    }                       


                ]

            },

            //=================================================
            // 変数146 = 13
            //=================================================
            13:{

                base:270,
                base1:347,  // 変数565が1のとき
                base2:405,  // 変数565が2以上のとき


                // アニメ：胸36[28,29,30]、口37[25,26,27]、キス38[40,41,42]、
                // 手39[37,38,39]、足40[34,35,36]、尻41[31,32,33]、
                // 香り42[46,47,48]、魅了43[43,44,45]、乳首44[49,50,51]
                // 成功時演出 
                animationMode:"state",                
                successAnimation:39,
                successSe:"",
                successCommonEvent:0,


                failAnimation:0,
                failSe:"",
                failCommonEvent:0,


                states:[


                    {
                        stage:[25,26,27],
                        chance:100,
                        animation:37  
                    },

                    {
                        stage:[43,44,45],
                        chance:80,
                        animation:43  
                    }                    
                    


                ]

            },   

            //=================================================
            // 変数146 = 15
            //=================================================
            15:{

                base:297,
                base1:381,  // 変数565が1のとき
                base2:445,  // 変数565が2以上のとき


                // アニメ：胸36[28,29,30]、口37[25,26,27]、キス38[40,41,42]、
                // 手39[37,38,39]、足40[34,35,36]、尻41[31,32,33]、
                // 香り42[46,47,48]、魅了43[43,44,45]、乳首44[49,50,51]
                // 成功時演出 
                animationMode:"state",                
                successAnimation:39,
                successSe:"",
                successCommonEvent:0,


                failAnimation:0,
                failSe:"",
                failCommonEvent:0,


                states:[


                    {
                        stage:[28,29,30],
                        chance:100,
                        animation:36  
                    }

                ]

            }, 

            //=================================================
            // 変数146 = 16 付与なしのため空白
            //=================================================
            16:{

                base:320,
                base1:411,  // 変数565が1のとき
                base2:480,  // 変数565が2以上のとき


                // アニメ：胸36[28,29,30]、口37[25,26,27]、キス38[40,41,42]、
                // 手39[37,38,39]、足40[34,35,36]、尻41[31,32,33]、
                // 香り42[46,47,48]、魅了43[43,44,45]、乳首44[49,50,51]
                // 成功時演出 
                animationMode:"all",                
                successAnimation:37,
                successSe:"",
                successCommonEvent:0,


                failAnimation:0,
                failSe:"",
                failCommonEvent:0,


                states:[


                    {
                        stage:[25,26,27],
                        chance:100
                    }


                ]

            },              

            //=================================================
            // 変数146 = 17
            //=================================================
            17:{

                base:320,
                base1:411,  // 変数565が1のとき
                base2:480,  // 変数565が2以上のとき


                // アニメ：胸36[28,29,30]、口37[25,26,27]、キス38[40,41,42]、
                // 手39[37,38,39]、足40[34,35,36]、尻41[31,32,33]、
                // 香り42[46,47,48]、魅了43[43,44,45]、乳首44[49,50,51]
                // 成功時演出 
                animationMode:"state",                
                successAnimation:39,
                successSe:"",
                successCommonEvent:0,


                failAnimation:0,
                failSe:"",
                failCommonEvent:0,


                states:[

                   
                    {
                        stage:[34,35,36],
                        chance:80,
                        animation:40 
                    },
                    
                    {
                        stage:[31,32,33],
                        chance:100,
                        animation:41 
                    },
                    
                    {
                        stage:[43,44,45],
                        chance:70,
                        animation:43 
                    }                    
                    


                ]

            },   
            
           
            
            //=================================================
            // 変数146 = 19
            //=================================================
            19:{

                base:360,
                base1:462,  // 変数565が1のとき
                base2:540,  // 変数565が2以上のとき


                // アニメ：胸36[28,29,30]、口37[25,26,27]、キス38[40,41,42]、
                // 手39[37,38,39]、足40[34,35,36]、尻41[31,32,33]、
                // 香り42[46,47,48]、魅了43[43,44,45]、乳首44[49,50,51]
                // 成功時演出 
                animationMode:"state",                
                successAnimation:39,
                successSe:"",
                successCommonEvent:0,


                failAnimation:0,
                failSe:"",
                failCommonEvent:0,


                states:[


                    {
                        stage:[28,29,30],
                        chance:100,
                        animation:36  
                    },

                    {
                        stage:[31,32,33],
                        chance:80,
                        animation:41 
                    },   
                   
                    {
                        stage:[43,44,45],
                        chance:70,
                        animation:43 
                    }                    
                    


                ]

            },  

            //=================================================
            // 変数146 = 20
            //=================================================
            20:{

                base:800,
                base1:1028,  // 変数565が1のとき
                base2:1200,  // 変数565が2以上のとき


                // アニメ：胸36[28,29,30]、口37[25,26,27]、キス38[40,41,42]、
                // 手39[37,38,39]、足40[34,35,36]、尻41[31,32,33]、
                // 香り42[46,47,48]、魅了43[43,44,45]、乳首44[49,50,51]
                // 成功時演出 
                animationMode:"state",                
                successAnimation:39,
                successSe:"",
                successCommonEvent:0,


                failAnimation:0,
                failSe:"",
                failCommonEvent:0,


                states:[


                    {
                        stage:[25,26,27],
                        chance:100,
                        animation:37  
                    },
                    
                    {
                        stage:[40,41,42],
                        chance:80,
                        animation:38  
                    },                     

                    {
                        stage:[31,32,33],
                        chance:80,
                        animation:41  
                    }                     


                ]

            },          
            
            //=================================================
            // 変数146 = 21
            //=================================================
            21:{

                base:570,
                base1:732,  // 変数565が1のとき
                base2:855,  // 変数565が2以上のとき                

                // アニメ：胸36[28,29,30]、口37[25,26,27]、キス38[40,41,42]、
                // 手39[37,38,39]、足40[34,35,36]、尻41[31,32,33]、
                // 香り42[46,47,48]、魅了43[43,44,45]、乳首44[49,50,51]
                // 成功時演出 
                animationMode:"state",                
                successAnimation:39,
                successSe:"",
                successCommonEvent:0,


                failAnimation:0,
                failSe:"",
                failCommonEvent:0,


                states:[


                    {
                        stage:[40,41,42],
                        chance:80,
                        animation:38  
                    },

                    {
                        stage:[34,35,36],
                        chance:80,
                        animation:40
                    }              
                

                ]

            },   
            
            //=================================================
            // 変数146 = 23
            //=================================================
            23:{

                base:320,
                base1:410,  // 変数565が1のとき
                base2:490,  // 変数565が2以上のとき                

                // アニメ：胸36[28,29,30]、口37[25,26,27]、キス38[40,41,42]、
                // 手39[37,38,39]、足40[34,35,36]、尻41[31,32,33]、
                // 香り42[46,47,48]、魅了43[43,44,45]、乳首44[49,50,51]
                // 成功時演出 
                animationMode:"state",                
                successAnimation:39,
                successSe:"",
                successCommonEvent:0,


                failAnimation:0,
                failSe:"",
                failCommonEvent:0,


                states:[


                    {
                        stage:[28,29,30],
                        chance:100,
                        animation:36  
                    },

                    {
                        stage:[34,35,36],
                        chance:80,
                        animation:40
                    },
                    
                    {
                        stage:[46,47,48],
                        chance:70,
                        animation:42  
                    }                    
                

                ]

            },  
            
            //=================================================
            // 変数146 = 24
            //=================================================
            24:{

                base:400,
                base1:500,  // 変数565が1のとき
                base2:600,  // 変数565が2以上のとき


                // アニメ：胸36[28,29,30]、口37[25,26,27]、キス38[40,41,42]、
                // 手39[37,38,39]、足40[34,35,36]、尻41[31,32,33]、
                // 香り42[46,47,48]、魅了43[43,44,45]、乳首44[49,50,51]
                // 成功時演出 
                animationMode:"state",                
                successAnimation:39,
                successSe:"",
                successCommonEvent:0,


                failAnimation:0,
                failSe:"",
                failCommonEvent:0,


                states:[


                    {
                        stage:[37,38,39],
                        chance:100,
                        animation:39  
                    },

                    {
                        stage:[49,50,51],
                        chance:100,
                        animation:44
                    }
                                

                ]

            },             
            
            //=================================================
            // 変数146 = 27
            //=================================================
            27:{

                base:470,
                base1:604,  // 変数565が1のとき
                base2:705,  // 変数565が2以上のとき


                // アニメ：胸36[28,29,30]、口37[25,26,27]、キス38[40,41,42]、
                // 手39[37,38,39]、足40[34,35,36]、尻41[31,32,33]、
                // 香り42[46,47,48]、魅了43[43,44,45]、乳首44[49,50,51]
                // 成功時演出 
                animationMode:"state",                
                successAnimation:39,
                successSe:"",
                successCommonEvent:0,


                failAnimation:0,
                failSe:"",
                failCommonEvent:0,


                states:[


                    {
                        stage:[28,29,30],
                        chance:80,
                        animation:36  
                    },

                    {
                        stage:[25,26,27],
                        chance:100,
                        animation:37 
                    },  
                    
                    {
                        stage:[46,47,48],
                        chance:80,
                        animation:42
                    },                      
                   
                    {
                        id:78,
                        chance:50
                    }                  
                    


                ]

            },  

            //=================================================
            // 変数146 = 29
            //=================================================
            29:{

                base:330,
                base1:415,  // 変数565が1のとき
                base2:495,  // 変数565が2以上のとき


                // アニメ：胸36[28,29,30]、口37[25,26,27]、キス38[40,41,42]、
                // 手39[37,38,39]、足40[34,35,36]、尻41[31,32,33]、
                // 香り42[46,47,48]、魅了43[43,44,45]、乳首44[49,50,51]
                // 成功時演出 
                animationMode:"state",                
                successAnimation:39,
                successSe:"",
                successCommonEvent:0,


                failAnimation:0,
                failSe:"",
                failCommonEvent:0,


                states:[


                    {
                        stage:[34,35,36],
                        chance:100,
                        animation:40  
                    },

                    {
                        stage:[49,50,51],
                        chance:100,
                        animation:44 
                    }

                ]

            },              
            
            //=================================================
            // 変数146 = 31
            //=================================================
            31:{

                // 変数565が0のとき
                base: enemy31Changed ? 430 : 360,

                // 変数565が1のとき
                base1: enemy31Changed ? 552 : 482,

                // 変数565が2以上のとき
                base2: enemy31Changed ? 645 : 540,

                // 成功時演出
                animationMode:"state",
                successAnimation:39,
                successSe:"",
                successCommonEvent:0,

                // 失敗時演出
                failAnimation:0,
                failSe:"",
                failCommonEvent:0,

                // 変数564に応じて付与候補を切り替える
                states: enemy31Changed
                    ? [
                        // 変更後：段階ステート40～42
                        {
                            stage:[40,41,42],
                            chance:100,
                            animation:38
                        },

                        // 変更後：段階ステート25～26
                        {
                            stage:[25,26,27],
                            chance:100,
                            animation:37
                        }

                    ]
                    : [

                        // 変更後：段階ステート25～26
                        {
                            stage:[25,26],
                            chance:80,
                            animation:37
                        },

                        // 初期：段階ステート40～42のみ
                        {
                            stage:[40,41,42],
                            chance:100,
                            animation:38
                        }
                    ]

            },
                        
            //=================================================
            // 変数146 = 35
            // スイッチ177：ONなら現在の設定、OFFなら初期設定
            //=================================================
            35: $gameSwitches.value(177) ? {

                // ── スイッチ177がON ──
                base:462,  // 変数565が0のとき
                base1:594, // 変数565が1のとき
                base2:693, // 変数565が2以上のとき

                // 成功時演出
                animationMode:"state",
                successAnimation:39,
                successSe:"",
                successCommonEvent:0,

                // 失敗時演出
                failAnimation:0,
                failSe:"",
                failCommonEvent:0,

                states:[
                    {
                        stage:[34,35,36],
                        chance:100,
                        animation:40
                    },
                    {
                        stage:[46,47,48],
                        chance:80,
                        animation:42
                    },                    
                    {
                        stage:[43,44,45],
                        chance:80,
                        animation:43
                    }
                ]

            } : {

                // ── スイッチ177がOFF ──
                base:120,   // 変数565が0のとき
                base1:154,  // 変数565が1のとき
                base2:180, // 変数565が2以上のとき

                // 成功時演出
                animationMode:"state",
                successAnimation:17,
                successSe:"",
                successCommonEvent:0,

                // 失敗時演出
                failAnimation:0,
                failSe:"",
                failCommonEvent:0,

                states:[
                    {
                        stage:[28,29,30],
                        chance:100,
                        animation:36
                    },
                    {
                        stage:[46,47,48],
                        chance:80,
                        animation:42
                    }
                ]

            },        
            
            //=================================================
            // 変数146 = 39
            //=================================================
            39:{

                base:420,
                base1:540,  // 変数565が1のとき
                base2:630,  // 変数565が2以上のとき


                // アニメ：胸36[28,29,30]、口37[25,26,27]、キス38[40,41,42]、
                // 手39[37,38,39]、足40[34,35,36]、尻41[31,32,33]、
                // 香り42[46,47,48]、魅了43[43,44,45]、乳首44[49,50,51]
                // 成功時演出 
                animationMode:"state",                
                successAnimation:39,
                successSe:"",
                successCommonEvent:0,


                failAnimation:0,
                failSe:"",
                failCommonEvent:0,


                states:[


                    {
                        stage:[34,35,36],
                        chance:100,
                        animation:40  
                    },
                   
                    {
                        stage:[49,50,51],
                        chance:80,
                        animation:44
                    },
                    
                    {
                        id:78,
                        chance:50
                    }     
                    


                ]

            },             
            


            //=================================================
            // 4～40はここへ追加
            //=================================================


        };

    }
    //=========================================================
    // ステート処理
    //=========================================================

    static applyStates(actor,setting){

        // 個別判定に成功したステートの
        // アニメーション番号を保存
        const stateAnimations = [];

        setting.states.forEach(data=>{

            //-------------------------------------------------
            // 個別確率
            //-------------------------------------------------

            const chance =
                data.chance !== undefined
                ? data.chance
                : 100;

            if(Math.random() * 100 >= chance){
                return;
            }

            let applied = false;

            //-------------------------------------------------
            // 通常ステート
            //-------------------------------------------------

            if(data.id){

                actor.addState(data.id);

                // 実際にステートが付与されていれば成功
                applied = actor.isStateAffected(data.id);

            }

            //-------------------------------------------------
            // 段階ステート
            //-------------------------------------------------

            if(data.stage){

                // advanceStageから付与・段階上昇したかを受け取る
                applied = this.advanceStage(
                    actor,
                    data.stage
                );

            }

            //-------------------------------------------------
            // ステート別アニメーションを保存
            //-------------------------------------------------

            if(
                applied &&
                data.animation !== undefined &&
                data.animation > 0
            ){
                stateAnimations.push(data.animation);
            }

        });

        return stateAnimations;

    }    


    //=========================================================
    // 段階ステート処理
    //=========================================================

    static advanceStage(actor, stages) {

        // 対象アクターID
        const actorId = actor.actorId();

        // 敵キャラ管理番号
        // 変数146の値を使用
        const enemyNo = $gameVariables.value(146);

        // アクターと敵キャラの組み合わせに対応する
        // 敗北回数を取得
        let checkValue = 0;

        if (
            window.EnemyInteractionRecords &&
            typeof EnemyInteractionRecords.get === "function"
        ) {
            checkValue = EnemyInteractionRecords.get(
                actorId,
                enemyNo,
                "defeat"
            );
        } else {
            console.warn(
                "StateChanceManager：EnemyInteractionRecordsが見つかりません。"
            );
        }

        // 敗北回数が3回以上なら1段飛ばし
        // 敗北回数が5回以上なら最終段階
        const skip1 = checkValue >= 1;
        const skip2 = checkValue >= 2;

        console.log("段階処理開始");
        console.log("対象アクターID:", actorId);
        console.log("敵キャラ管理番号:", enemyNo);
        console.log("敗北回数:", checkValue);
        console.log("現在ステート:", actor._states);
        console.log("確認対象:", stages);

        const maxState = stages[stages.length - 1];

        if (actor.isStateAffected(maxState)) {

            console.log("最大段階");

            // すでに最終段階なので、新しい付与は行わない
            return false;
        }

        for (let i = stages.length - 2; i >= 0; i--) {

            console.log(
                "確認ステート",
                stages[i],
                actor.isStateAffected(stages[i])
            );

            if (actor.isStateAffected(stages[i])) {

                actor.removeState(stages[i]);

                let nextIndex;

                if (skip2) {

                    // 敗北5回以上：最終段階へ
                    nextIndex = stages.length - 1;

                } else if (skip1) {

                    // 敗北3～4回：1段飛ばし
                    nextIndex = Math.min(
                        i + 2,
                        stages.length - 1
                    );

                } else {

                    // 敗北0～2回：通常の1段階上昇
                    nextIndex = Math.min(
                        i + 1,
                        stages.length - 1
                    );
                }

                console.log(
                    stages[i] + " → " + stages[nextIndex]
                );

                actor.addState(stages[nextIndex]);
                actor.refresh();

                return true;
            }
        }

        //-------------------------------------------------
        // 初回付与
        //-------------------------------------------------

        if (skip2) {

            // 敗北5回以上なら、最初から最終段階
            console.log(
                "初回付与（最終段階）",
                stages[stages.length - 1]
            );

            actor.addState(
                stages[stages.length - 1]
            );

        } else if (skip1) {

            // 敗北3～4回なら、最初から2段階目
            console.log(
                "初回付与（1段飛ばし）",
                stages[1]
            );

            actor.addState(stages[1]);

        } else {

            // 敗北0～2回なら、通常どおり1段階目
            console.log(
                "初回付与",
                stages[0]
            );

            actor.addState(stages[0]);
        }

        return true;
    }


    //=========================================================
    // 成功時処理
    //=========================================================

    static onSuccess(actor,setting,stateAnimations){

        //-----------------------------------------------------
        // アニメーション
        //-----------------------------------------------------

        const eventId = $gameVariables.value(153);
        const event = $gameMap.event(eventId);

        if(event){

            //-------------------------------------------------
            // ステートごとのアニメーション
            //-------------------------------------------------

            if(setting.animationMode === "state"){

                // 同じアニメーション番号の重複を除外
                const animations = [
                    ...new Set(stateAnimations || [])
                ];

                animations.forEach(animationId=>{

                    if(animationId > 0){

                        $gameTemp.requestAnimation(
                            [event],
                            animationId
                        );

                    }

                });

            }

            //-------------------------------------------------
            // 一括アニメーション
            //-------------------------------------------------

            else if(setting.animationMode === "all"){

                if(setting.successAnimation > 0){

                    $gameTemp.requestAnimation(
                        [event],
                        setting.successAnimation
                    );

                }

            }

        }else{

            console.warn(
                "StateChanceManager : Animation Target Event Not Found : " +
                eventId
            );

        }

        //-----------------------------------------------------
        // SE
        //-----------------------------------------------------

        if(setting.successSe){

            AudioManager.playSe({
                name:setting.successSe,
                volume:90,
                pitch:100,
                pan:0
            });

        }

        //-----------------------------------------------------
        // コモンイベント
        //-----------------------------------------------------

        if(setting.successCommonEvent > 0){

            $gameTemp.reserveCommonEvent(
                setting.successCommonEvent
            );

        }

    }


    //=========================================================
    // 失敗時処理
    //=========================================================
    static onFail(actor,setting){


        //-----------------------------------------------------
        // アニメーション
        //-----------------------------------------------------

        if(setting.failAnimation > 0){

            const eventId = $gameVariables.value(153);
            const event = $gameMap.event(eventId);

            if(event){

                $gameTemp.requestAnimation(
                    [event],
                    setting.failAnimation
                );

            }else{

                console.warn(
                    "StateChanceManager : Animation Target Event Not Found : " +
                    eventId
                );

            }

        }        



        //-----------------------------------------------------
        // SE
        //-----------------------------------------------------

        if(setting.failSe){

            AudioManager.playSe({
                name:setting.failSe,
                volume:90,
                pitch:100,
                pan:0
            });

        }



        //-----------------------------------------------------
        // コモンイベント
        //-----------------------------------------------------

        if(setting.failCommonEvent > 0){

            $gameTemp.reserveCommonEvent(
                setting.failCommonEvent
            );

        }


    }


}


//=============================================================
// 終了
//=============================================================

})();