import { useEffect, useState } from 'react';
import SelectedFiles from './components/SelectedFiles.jsx';
import CombinedFileSelector from './components/CombinedFileSelector.jsx';

function AppInterface() {
    const [filePaths, setFilePaths] = useState([]);
    const [colorCode, setColorCode] = useState('');
    const [downloadPath, setDownloadPath] = useState('');
    const [message, setMessage] = useState('');
    const [brand, setBrand] = useState('DSW');
    const [dimensions, setDimensions] = useState({ width: null, height: null, dpi: null });
    const [screen, setScreen] = useState('Rename');

    const handleWidthChange = (e) => {
        setDimensions({ ...dimensions, width: e.target.value });
    };

    const handleHeightChange = (e) => {
        setDimensions({ ...dimensions, height: e.target.value });
    };

    const handleDpiChange = (e) => {
        setDimensions({ ...dimensions, dpi: e.target.value });
    };

    useEffect(() => {
        window.electronAPI.getDownloadPath().then(path => {
            setDownloadPath(path);
        });
    }, []);

    const handleSelectDirectory = async () => {
        const pathFromDialog = await window.electronAPI.selectDirectory();
        setDownloadPath(pathFromDialog || '');
    };

    const handleRenameAndSave = () => {
        if (filePaths.length === 0) {
            setMessage("Please select at least one file.");
            return;
        }
        if (!colorCode || !downloadPath) {
            setMessage("Please fill in all fields.");
            return;
        }

        if (
            ((parseInt(dimensions.width, 10) < 200) && (parseInt(dimensions.width, 10) >= 0)) || 
            ((parseInt(dimensions.height, 10) < 200) && (parseInt(dimensions.height, 10) >= 0))) 
        {
            setMessage("Please fill the dimension fields above 200px or empty.");
            return;
        }

        filePaths.forEach(filePath => {
            const fileName = path.basename(filePath);
            const ext = path.extname(filePath);
            const nameWithoutExt = fileName.substring(0, fileName.length - ext.length);

            let newFileName;

            if (brand === 'DSW') {
                const lastChar = nameWithoutExt.slice(-1);

                let angleType = "";
                switch (lastChar) {
                    case "1": angleType = "ANGLE"; break;
                    case "2": angleType = "SIDE"; break;
                    case "3": angleType = "BACK"; break;
                    case "4": angleType = "TOP"; break;
                    case "5": angleType = "BOTTOM"; break;
                    default:
                        setMessage(`Last character "${lastChar}" is invalid. Must be 1-5 for file: ${fileName}`);
                        return;
                }

                const nameBeforeLastChar = nameWithoutExt.slice(0, -1);
                const parts = nameBeforeLastChar.split('_');

                if (parts.length < 2) {
                    setMessage(`Filename format is incorrect for ${fileName}. Expected at least one underscore.`);
                    return;
                }

                newFileName = `${parts[1]}_${colorCode}_${angleType}${ext}`;
            } else if (brand === "Macy's") {

                const lastChar = nameWithoutExt.slice(-1);

                let angleType = "";
                switch (lastChar) {
                    case "1": angleType = "OP"; break;
                    case "2": angleType = "1"; break;
                    case "3": angleType = "2"; break;
                    case "4": angleType = "3"; break;
                    case "5": angleType = "4"; break;
                    default:
                        setMessage(`Last character "${lastChar}" is invalid. Must be 1-5 for file: ${fileName}`);
                        return;
                }

                const nameBeforeLastChar = nameWithoutExt.slice(0, -1);
                const parts = nameBeforeLastChar.split('_');

                if (parts.length < 2) {
                    setMessage(`Filename format is incorrect for ${fileName}. Expected at least one underscore.`);
                    return;
                }

                newFileName = `${colorCode}_${angleType}${ext}`;
            } else if (brand === "Nordstorm") {

                const lastUnderscoreIndex = nameWithoutExt.lastIndexOf('_');

                if (lastUnderscoreIndex === -1) {
                    setMessage(`Filename format is incorrect for ${fileName}. Expected at least one underscore.`);
                    return;
                }

                const partBeforeUnderscore = nameWithoutExt.substring(0, lastUnderscoreIndex);
                const partAfterUnderscore = nameWithoutExt.substring(lastUnderscoreIndex);

                newFileName = `${partBeforeUnderscore}_${colorCode}${partAfterUnderscore}${ext}`;

            } else if (brand === "JcPenny") {

                const lastChar = nameWithoutExt.slice(-1);

                let angleType = "";
                let alphabetNumber = "";
                switch (lastChar) {
                    case "1": { alphabetNumber = 'A'; angleType = "QV"; } break;
                    case "2": { alphabetNumber = 'B'; angleType = "SV"; } break;
                    case "3": { alphabetNumber = 'C'; angleType = "BV"; } break;
                    case "4": { alphabetNumber = 'D'; angleType = "TV"; } break;
                    default:
                        setMessage(`Last character "${lastChar}" is invalid. Must be 1-4 for file: ${fileName}`);
                        return;
                }

                const nameBeforeLastChar = nameWithoutExt.slice(0, -1);
                const parts = nameBeforeLastChar.split('_');

                if (parts.length < 2) {
                    setMessage(`Filename format is incorrect for ${fileName}. Expected at least one underscore.`);
                    return;
                }

                newFileName = `${colorCode}${alphabetNumber}_M_VA_${angleType}_${parts[2]}${ext}`;
            }
            else {
                setMessage("Invalid brand selected.");
                return;
            }

            window.electronAPI.renameAndSave(
                filePath,
                newFileName,
                downloadPath,
                dimensions
            );

            window.electronAPI.onRenameReply((event, result) => {
                if (result.success) {
                    setMessage("Files renamed and saved successfully!");
                    setFilePaths([]);
                    setColorCode('');
                } else {
                    setMessage("Error renaming " + fileName + ": " + result.error);
                }
            });
        });
    };

    const handleResizeAndSave = () => {
        if (filePaths.length === 0) {
            setMessage("Please select at least one file.");
            return;
        }

        if (!dimensions.width || !dimensions.height || !downloadPath) {
            setMessage("Please fill in all fields.");
            return;
        }

        if (parseInt(dimensions.width, 10) < 200 || parseInt(dimensions.height, 10) < 200) {
            setMessage("Please fill the dimension fields above 200px.");
            return;
        }
        
        filePaths.forEach(filePath => {
            const fileName = path.basename(filePath);

            window.electronAPI.resizeAndSave(
                filePath,
                downloadPath,
                dimensions
            );

            window.electronAPI.onResizeReply((event, result) => {
                if (result.success) {
                    setMessage("Files resized and saved successfully!");
                    setFilePaths([]);
                } else {
                    setMessage("Error resazing " + fileName + ": " + result.error);
                }
            });
        });
    };

    useEffect(() => {
        setMessage('');
    }, [filePaths, colorCode, downloadPath]);

    return (
        <>
            <div className="app-container">
                <div className="top-bar">
                    <button 
                        className={screen == 'Rename' ? 'top-bar-button top-bar-button-selected' : screen == 'Resize' ? 'top-bar-button' : 'top-bar-button'} 
                        onClick={() => {setScreen('Rename'), setFilePaths([])}}>Rename
                    </button>
                    <button 
                        className={screen == 'Resize' ? 'top-bar-button top-bar-button-selected' : screen == 'Rename' ? 'top-bar-button' : 'top-bar-button'} 
                        onClick={() => {setScreen('Resize'), setFilePaths([])}}>Resize
                    </button>
                </div>
                <div className="app-background">
                    <div className='wrap'>
                        {screen == 'Rename' ? (
                            <>
                                <label className='vendor-label'>Choose vendor</label>
                                <select className='btn-def-style btn vendor-select' value={brand} onChange={(e) => setBrand(e.target.value)}>
                                    <option className='dropdown-item' value="DSW">DSW</option>
                                    <option value="Macy's">Macy's</option>
                                    <option value="Nordstorm">Nordstorm</option>
                                    <option value="JcPenny">JcPenny</option>
                                </select>
                                <div className='row'>
                                    <div className='col'>
                                        <CombinedFileSelector
                                            setFilePaths={setFilePaths}
                                            setMessage={setMessage}
                                            screen={screen}
                                        />
                                    </div>
                                    <div className='col col-right'>
                                        <SelectedFiles
                                            filePaths={filePaths}
                                            screen={screen}
                                        />
                                        {brand === 'DSW' ? (
                                            <input
                                                className='btn-def-style color-code-field'
                                                type="text"
                                                placeholder="Add Color Code"
                                                value={colorCode}
                                                onChange={(e) => setColorCode(e.target.value)}
                                            />
                                        ) : brand === "Macy's" ? (
                                            <input
                                                className='btn-def-style color-code-field'
                                                type="text"
                                                placeholder="Add Code Number (Macy's)"
                                                value={colorCode}
                                                onChange={(e) => setColorCode(e.target.value)}
                                            />
                                        ) : brand === "Nordstorm" ? (
                                            <input
                                                className='btn-def-style color-code-field'
                                                type="text"
                                                placeholder="Add Color Code"
                                                value={colorCode}
                                                onChange={(e) => setColorCode(e.target.value)}
                                            />
                                        ) : brand === "JcPenny" ? (
                                            <input
                                                className='btn-def-style color-code-field'
                                                type="text"
                                                placeholder="Add Code Number (JcPenny)"
                                                value={colorCode}
                                                onChange={(e) => setColorCode(e.target.value)}
                                            />
                                        ) :
                                            (
                                                <label>Invalid data selection</label>
                                            )}
                                    </div>
                                </div>

                                <button className='btn btn-def-style select-dir' onClick={handleSelectDirectory}>Select download directory</button>
                                <label className='dwn-path-label'>Download Path: {downloadPath}</label>

                                <br />
                                <label className='dimension-labels' htmlFor="height">Choose size &#40;optional&#41;</label>
                                <br />

                                <div className='dimension-fields dimension-field-left'>
                                    <input
                                        className='btn-def-style dimension-field'
                                        placeholder='width'
                                        type="number"
                                        id="width"
                                        min="200"
                                        value={dimensions.width || ''} 
                                        onChange={handleWidthChange}
                                    />
                                </div>
                                <div className='dimension-fields'>
                                    <input
                                        className='btn-def-style dimension-field'
                                        placeholder='height'
                                        type="number"
                                        id="height"
                                        min="200"
                                        value={dimensions.height || ''}
                                        onChange={handleHeightChange}
                                    />
                                </div>
                                <select className='btn-def-style btn dpi-select' value={dimensions.dpi} onChange={handleDpiChange}>
                                    <option value="" disabled selected>dpi</option>
                                    <option className='dropdown-item' value="72">72</option>
                                    <option value="300">300</option>
                                </select>
                                <div className='error-message'>{message}</div>
                                <button className='btn btn-save ' onClick={handleRenameAndSave}>Rename and save</button>
                            </>
                        ) : screen == 'Resize' ? (
                            <>
                                <div className='row'>
                                    <div className='col'>
                                        <CombinedFileSelector
                                            setFilePaths={setFilePaths}
                                            setMessage={setMessage}
                                            screen={screen}
                                        />
                                    </div>
                                    <div className='col col-right'>
                                        <SelectedFiles
                                            filePaths={filePaths}
                                            screen={screen}
                                        />
                                    </div>
                                </div>

                                <button className='btn btn-def-style select-dir' onClick={handleSelectDirectory}>Select download directory</button>
                                <label className='dwn-path-label'>Download Path: {downloadPath}</label>

                                <br />
                                <label className='dimension-labels' htmlFor="height">Choose size</label>
                                <br />
                                <div className='dimension-fields dimension-field-left'>
                                    <input
                                        className='btn-def-style dimension-field'
                                        placeholder='width'
                                        type="number"
                                        id="width"
                                        min="200"
                                        value={dimensions.width || ''}
                                        onChange={handleWidthChange}
                                    />
                                </div>
                                <div className='dimension-fields'>
                                    <input
                                        className='btn-def-style dimension-field'
                                        placeholder='height'
                                        type="number"
                                        id="height"
                                        min="200"
                                        value={dimensions.height || ''}
                                        onChange={handleHeightChange}
                                    />
                                </div>
                                <select className='btn-def-style btn dpi-select' value={dimensions.dpi} onChange={handleDpiChange}>
                                    <option value="" disabled selected>dpi</option>
                                    <option className='dropdown-item' value="72">72</option>
                                    <option value="300">300</option>
                                </select>
                                <div className='error-message'>{message}</div>
                                <button className='btn btn-save ' onClick={handleResizeAndSave}>Resize and save</button>
                            </>
                        ) : (
                            <div>Error. Page doesnt exist!</div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

export default AppInterface