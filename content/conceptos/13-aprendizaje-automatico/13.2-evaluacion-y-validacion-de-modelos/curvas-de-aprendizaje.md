---
id: curvas-de-aprendizaje
titulo: Curvas de aprendizaje
titulo_en: Learning curves
alias:
  - curva de aprendizaje
  - error contra tamaño de muestra
modulo: 13
submodulo: '13.2'
orden: 31
nivel: basico
prerrequisitos:
  - validacion-cruzada-k-fold
  - dilema-sesgo-varianza
relaciones:
  - tipo: contrasta
    id: curvas-de-validacion
etiquetas:
  - tamaño de muestra
  - diagnóstico
  - sesgo y varianza
  - más datos
  - generalización
resumen: >
  Gráfica del error de entrenamiento y del error de validación contra el número de ejemplos de entrenamiento.
  Indica si conseguir más datos ayudaría o si el modelo está limitado por su sesgo.
formula: 'n \mapsto \big(\overline{\text{err}}_{\text{ent}}(n),\ \overline{\text{err}}_{\text{val}}(n)\big)'
visualizacion:
  componente: CrossValidationViz
  parametros:
    modo: aprendizaje
    valores:
      n: 40
      grado: 3
      ruido: 0.3
    casos:
      - nombre: 'Predicción de demanda eléctrica'
        descripcion: 'Con un polinomio de grado 3, las dos curvas se juntan cerca del ruido al crecer los datos: el modelo tiene la flexibilidad adecuada.'
        valores: {n: 40, grado: 3, ruido: 0.3}
      - nombre: 'Modelo rígido'
        descripcion: 'Con una recta, las curvas se juntan pronto pero muy por encima del ruido: más datos no ayudarán, hace falta un modelo más flexible.'
        valores: {n: 40, grado: 1, ruido: 0.3}
      - nombre: 'Modelo flexible'
        descripcion: 'Con grado 9, la brecha entre las curvas es enorme con pocos datos y solo se cierra cuando hay bastantes más ejemplos que coeficientes: más datos sí ayudarán.'
        valores: {n: 40, grado: 9, ruido: 0.3}
referencias:
  - clave: james-isl
  - clave: goodfellow
publicado: true
---

## Intuición

Una empresa eléctrica tiene un modelo de demanda que no funciona tan bien como quisiera y se pregunta si vale la pena pagar por más datos históricos. La curva de aprendizaje responde esa pregunta antes de pagar. Se entrena el modelo con 10, 20, 40 ejemplos y así sucesivamente, y en cada caso se mide el error de entrenamiento y el error en datos nuevos.

La forma de las dos curvas cuenta la historia. Con pocos datos, el modelo los ajusta con facilidad y el error de entrenamiento es bajo, pero el de validación es alto: hay una brecha grande. Al crecer los datos, el error de entrenamiento sube, porque es más difícil ajustarlos todos, y el de validación baja. Si las dos curvas convergen hacia el nivel del ruido, el modelo es adecuado. Si convergen pronto pero a un nivel alto, el problema es el sesgo: el modelo es demasiado simple y más datos no ayudarán. Si la brecha sigue abierta al final, el problema es la varianza, y más datos sí ayudarán.

Es una herramienta de diagnóstico: no mejora el modelo, pero dice qué tipo de mejora buscar.

## Definición

:::definicion[Curva de aprendizaje]
Para tamaños de entrenamiento $n_1 < n_2 < \cdots$, se entrena el modelo con $n$ ejemplos y se calculan su error en esos mismos ejemplos, $\text{err}_{\text{ent}}(n)$, y su error en datos de validación, $\text{err}_{\text{val}}(n)$. Promediando sobre varias submuestras de cada tamaño, la **curva de aprendizaje** es la gráfica de
$$
n \mapsto \big(\overline{\text{err}}_{\text{ent}}(n),\ \overline{\text{err}}_{\text{val}}(n)\big).
$$
:::

Con pérdida cuadrática, ambas curvas tienden a la suma del ruido $\sigma^2$ y el sesgo al cuadrado del modelo cuando $n \to \infty$.

:::nota[Qué representa cada elemento]
- $\text{err}_{\text{ent}}(n)$ = el error del modelo en los días que usó para aprender.
- $\text{err}_{\text{val}}(n)$ = su error en días nuevos.
- La brecha entre ambas = cuánto se ajustó a particularidades de su muestra.
:::

:::nota[Qué hace cada parámetro]
- **$n$ marcado:** solo mueve la línea vertical que señala un tamaño concreto.
- **$d$, grado:** si es bajo, las curvas convergen pronto y alto; si es alto, la brecha inicial es grande y se cierra despacio.
- **$\sigma$, ruido:** fija el nivel mínimo al que pueden bajar ambas curvas.
:::

:::nota[Qué significa cada símbolo]
- $n$: número de ejemplos de entrenamiento; $\text{err}_{\text{ent}}$, $\text{err}_{\text{val}}$: errores de entrenamiento y validación.
- La barra indica promedio sobre submuestras; $\sigma^2$: varianza del ruido.
:::

## Cómo usar la visualización

La curva azul es el error de entrenamiento y la naranja el error en 400 datos nuevos, promediados sobre 15 submuestras de cada tamaño; la línea punteada horizontal es el ruido $\sigma^2$. La línea vertical marca un tamaño, cuyos valores da el panel, y la reproducción la recorre de 10 a 200 ejemplos. Los casos cargan un modelo adecuado, uno rígido y uno flexible.

Carga el modelo rígido y observa que las curvas se juntan lejos del ruido. Carga el flexible y observa la brecha inicial. Reproduce y lee cómo cambia la brecha con el tamaño.

## Ejemplo

Se registran los errores cuadráticos medios de un modelo con 50, 200 y 800 ejemplos; el ruido es $\sigma^2 = 0.09$.

1. Con 50: entrenamiento $0.05$, validación $0.30$. Brecha $0.25$: el modelo memoriza parte de la muestra.
2. Con 200: entrenamiento $0.08$, validación $0.16$. Brecha $0.08$.
3. Con 800: entrenamiento $0.09$, validación $0.11$. Ambas se acercan a $\sigma^2$.
4. Diagnóstico: el problema era varianza y se resuelve con datos; el modelo tiene la flexibilidad suficiente.
5. Si con 800 ejemplos ambas curvas estuvieran en $0.40$, muy por encima de $0.09$, el diagnóstico sería sesgo: habría que usar un modelo más flexible o mejores variables.

:::figura[Modelo rígido: con una recta, las curvas se juntan pronto pero quedan muy por encima del ruido; más datos no las bajan.]{componente="CrossValidationViz"}
```yaml
modo: aprendizaje
valores:
  n: 100
  grado: 1
  ruido: 0.3
```
:::

## Propiedades

- **Entrenamiento creciente:** en promedio, el error de entrenamiento sube con $n$, porque es más difícil ajustar más puntos.
- **Validación decreciente:** en promedio, el error de validación baja con $n$.
- **Convergencia:** ambas tienden al mismo valor, el error del mejor modelo de la familia.
- **Diagnóstico de sesgo:** curvas que se juntan alto indican que hace falta más flexibilidad.
- **Diagnóstico de varianza:** una brecha que sigue abierta indica que hacen falta más datos o regularización.

:::figura[Modelo flexible: con grado 9 la brecha es enorme con pocos datos y solo se cierra cuando hay bastantes más ejemplos que coeficientes; con 30 ejemplos, el error de validación ronda 1.]{componente="CrossValidationViz"}
```yaml
modo: aprendizaje
valores:
  n: 30
  grado: 9
  ruido: 0.3
```
:::

## Errores comunes

- **Confundirla con la curva de entrenamiento de una red.** La curva de aprendizaje varía el tamaño de la muestra; la curva de pérdida por época varía el tiempo de entrenamiento.
- **Medir la validación con los mismos datos.** El error de validación debe calcularse con datos que no se usaron para entrenar.
- **Usar una sola submuestra por tamaño.** Las curvas son ruidosas; conviene promediar varias.
- **Concluir que siempre ayudan más datos.** Si el modelo está limitado por el sesgo, más datos no bajan el error.

:::figura[Mucho ruido: con desviación 0.6 ambas curvas convergen hacia un nivel mayor, porque el ruido fija el mínimo posible.]{componente="CrossValidationViz"}
```yaml
modo: aprendizaje
semilla: 3
valores:
  n: 100
  grado: 3
  ruido: 0.6
```
:::

## Conexiones

Diagnostica el [[dilema-sesgo-varianza]] en función del tamaño de muestra, usando validación como en la [[validacion-cruzada-k-fold]]. Se contrasta con las [[curvas-de-validacion]], que varían un hiperparámetro con los datos fijos. La convergencia de las dos curvas es la [[generalizacion]] que mejora al crecer la muestra.

## Formulario

:::formula[Curva de aprendizaje]
$$
n \mapsto \big(\overline{\text{err}}_{\text{ent}}(n),\ \overline{\text{err}}_{\text{val}}(n)\big)
$$

- $n$: número de ejemplos de entrenamiento; la barra indica promedio sobre submuestras.
:::

:::formula[Límite con pérdida cuadrática]
$$
\lim_{n \to \infty} \overline{\text{err}}_{\text{val}}(n) = \sigma^2 + \text{sesgo}^2
$$

- $\sigma^2$: ruido; $\text{sesgo}^2$: error cuadrático del mejor modelo de la familia respecto a la función verdadera.
:::

:::formula[Brecha]
$$
\text{brecha}(n) = \overline{\text{err}}_{\text{val}}(n) - \overline{\text{err}}_{\text{ent}}(n)
$$

- Mide la varianza del modelo con $n$ ejemplos; se reduce al crecer $n$.
:::
