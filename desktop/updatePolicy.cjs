function updateErrorMessage(error){
  if(error?.code==='ERR_UPDATER_LATEST_VERSION_NOT_FOUND'||/\b404\b|No published versions/i.test(error?.message||'')){
    return 'Обновления ещё не опубликованы. Вы можете продолжать играть.';
  }
  return 'Не удалось проверить или скачать обновление. Проверьте интернет и попробуйте ещё раз. Текущая версия сохранена.';
}
module.exports={updateErrorMessage};
