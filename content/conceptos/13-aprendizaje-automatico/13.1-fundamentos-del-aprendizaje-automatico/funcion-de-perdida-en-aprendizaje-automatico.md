---
id: funcion-de-perdida-en-aprendizaje-automatico
titulo: Función de pérdida en aprendizaje automático
titulo_en: Loss function
alias:
  - pérdida
  - función de costo
  - función objetivo
modulo: 13
submodulo: '13.1'
orden: 8
nivel: basico
prerrequisitos:
  - clasificacion-vs-regresion
relaciones:
  - tipo: relacionado
    id: minimizacion-del-riesgo-empirico
etiquetas:
  - pérdida cuadrática
  - pérdida absoluta
  - pérdida de Huber
  - bisagra
  - pérdida logística
resumen: >
  Función que asigna un costo a cada predicción según qué tan lejos queda del valor real. Elegirla
  define qué significa equivocarse y, con ello, qué regla termina aprendiendo el algoritmo.
formula: 'L(y, \hat y) \ge 0, \qquad (y - \hat y)^2, \quad |y - \hat y|, \quad \max(0, 1 - y f(\mathbf{x})), \quad \log_2\!\big(1 + e^{-y f(\mathbf{x})}\big)'
visualizacion:
  componente: BiasVarianceViz
  parametros:
    modo: perdidas
    familia: regresion
    valores:
      punto: 1.5
      delta: 1
    casos:
      - nombre: 'Error pequeño'
        descripcion: 'Residuo de 0.5: la pérdida cuadrática, 0.25, es menor que la absoluta, 0.5; equivocarse poco casi no se castiga.'
        valores: {punto: 0.5, delta: 1}
      - nombre: 'Error grande'
        descripcion: 'Residuo de 3: la cuadrática vale 9, la absoluta 3 y Huber 2.5; un solo error grande pesa mucho más con la cuadrática.'
        valores: {punto: 3, delta: 1}
      - nombre: 'Huber casi cuadrática'
        descripcion: 'Con δ = 2.5, Huber coincide con la mitad de la cuadrática en casi todo el rango y solo se vuelve lineal en los extremos.'
        valores: {punto: 2, delta: 2.5}
referencias:
  - clave: hastie-esl
  - clave: bishop
  - clave: murphy
publicado: true
---

## Intuición

Una empresa de mensajería predice cuántos minutos tardará cada entrega. Equivocarse por dos minutos casi no importa; equivocarse por una hora enfurece al cliente. La función de pérdida traduce esa valoración a números: dice cuánto cuesta cada error. Todo algoritmo de aprendizaje busca la regla que hace pequeña la pérdida promedio, así que elegir la pérdida es decidir qué errores se quieren evitar a toda costa y cuáles se toleran.

La pérdida cuadrática eleva el error al cuadrado: un error de diez minutos cuesta cien, y uno de sesenta, tres mil seiscientos. Castiga de forma desproporcionada los errores grandes y por eso es sensible a datos atípicos. La pérdida absoluta crece en proporción al error y tolera mejor los atípicos. La de Huber combina ambas: cuadrática para errores pequeños y lineal para los grandes.

En clasificación, el error natural es contar los aciertos y fallos, pero esa cuenta no indica en qué dirección mejorar. Por eso se usan pérdidas sustitutas, como la bisagra o la logística, que también castigan los aciertos por un margen estrecho y dan una señal suave que un optimizador puede seguir.

## Definición

:::definicion[Función de pérdida]
Una **función de pérdida** es una función $L(y, \hat y) \ge 0$ que mide el costo de predecir $\hat y$ cuando el valor real es $y$, con $L(y, y) = 0$ en las pérdidas de regresión usuales. El **riesgo** de una regla $f$ es su pérdida esperada $R(f) = \mathbb{E}[L(Y, f(\mathbf{X}))]$.
:::

Pérdidas de regresión, en términos del residuo $r = y - \hat y$:
$$
L_2(r) = r^2, \qquad L_1(r) = |r|, \qquad L_\delta(r) = \begin{cases} \tfrac{1}{2} r^2 & |r| \le \delta \\ \delta\big(|r| - \tfrac{1}{2}\delta\big) & |r| > \delta \end{cases}
$$

Pérdidas de clasificación binaria con etiquetas $y \in \{-1, 1\}$ y puntuación $f(\mathbf{x})$, en términos del margen $m = y f(\mathbf{x})$:
$$
L_{0\text{-}1}(m) = \mathbf{1}\{m \le 0\}, \quad L_{\text{bis}}(m) = \max(0, 1 - m), \quad L_{\log}(m) = \log_2(1 + e^{-m}), \quad L_{\exp}(m) = e^{-m}.
$$

:::nota[Qué representa cada elemento]
- $r$ = cuántos minutos se equivocó la predicción de una entrega, con signo.
- $m$ = en clasificación, qué tan del lado correcto de la frontera quedó el caso: positivo si acertó, negativo si falló.
- $L$ = el costo que se le asigna a ese error.
:::

:::nota[Qué hace cada parámetro]
- **$r$ o $m$, punto evaluado:** el error o el margen de un caso. Si el residuo crece, la cuadrática se dispara y la absoluta crece de forma lineal; si el margen crece, las pérdidas de clasificación bajan hacia cero.
- **$\delta$, umbral de Huber:** dónde cambia de cuadrática a lineal. Si aumenta, Huber se parece más a la cuadrática; si disminuye, a la absoluta.
:::

:::nota[Qué significa cada símbolo]
- $y$: valor real; $\hat y$: predicción; $r$: residuo; $\mathbf{x}$: entrada; $f(\mathbf{x})$: puntuación del clasificador.
- $m$: margen; $\delta$: umbral de Huber; $\mathbf{1}\{\cdot\}$: indicadora; $e$: base del logaritmo natural.
- $R(f)$: riesgo; $\mathbb{E}$: esperanza sobre los casos nuevos.
:::

## Cómo usar la visualización

La gráfica muestra varias pérdidas sobre el mismo eje: el residuo en regresión o el margen en clasificación. La línea vertical marca el punto que se evalúa y los círculos dan el valor de cada pérdida en él, que el panel y la fórmula repiten con números. La reproducción recorre el eje de izquierda a derecha. En regresión, el control $\delta$ cambia la pérdida de Huber.

Mueve el residuo a 3 y compara cuánto más castiga la cuadrática. Reduce $\delta$ y observa que Huber se acerca a la absoluta. En la versión de clasificación, pasa el margen de negativo a positivo y observa que la cero-uno salta mientras las demás bajan suavemente.

## Ejemplo

Se predicen tres tiempos de entrega con residuos $r = 0.5$, $-2$ y $4$ horas, y se clasifican tres correos con márgenes $m = 2$, $0.3$ y $-1$.

1. Cuadrática: $0.25$, $4$ y $16$; promedio $6.75$. El error de 4 horas aporta casi todo.
2. Absoluta: $0.5$, $2$ y $4$; promedio $2.17$.
3. Huber con $\delta = 1$: $\tfrac{1}{2}(0.5)^2 = 0.125$, $1 \cdot (2 - 0.5) = 1.5$ y $1 \cdot (4 - 0.5) = 3.5$; promedio $1.71$.
4. Clasificación: la cero-uno da $0$, $0$ y $1$, porque solo el tercer correo quedó del lado equivocado. La bisagra da $0$, $0.7$ y $2$: castiga también al segundo, que acertó por poco margen.
5. Logística en base 2: $\log_2(1 + e^{-2}) \approx 0.183$, $\log_2(1 + e^{-0.3}) \approx 0.800$ y $\log_2(1 + e^{1}) \approx 1.895$. La exponencial: $0.135$, $0.741$ y $2.718$.

:::figura[Pérdidas de clasificación: con margen -1 la cero-uno vale 1, la bisagra 2, la logística 1.895 y la exponencial 2.718; todas las sustitutas quedan por encima de la cero-uno.]{componente="BiasVarianceViz"}
```yaml
modo: perdidas
familia: clasificacion
valores:
  punto: -1
```
:::

## Propiedades

- **La pérdida decide el óptimo:** con pérdida cuadrática, la mejor predicción constante es la media; con la absoluta, la mediana.
- **Sensibilidad a atípicos:** la cuadrática crece como $r^2$, así que un solo dato extremo puede dominar el promedio; Huber y la absoluta crecen como $|r|$.
- **Convexidad:** la cuadrática, la absoluta, Huber, la bisagra, la logística y la exponencial son convexas en $\hat y$ o en $m$, lo que facilita minimizarlas; la cero-uno no lo es.
- **Cotas superiores:** la bisagra, la logística en base 2 y la exponencial valen 1 en $m = 0$ y son mayores o iguales que la cero-uno en todo margen.
- **Diferenciabilidad:** la cuadrática, Huber y la logística son derivables en todas partes; la absoluta y la bisagra tienen un pico donde no lo son.

:::figura[Error grande en regresión: con residuo 3 la cuadrática vale 9 mientras la absoluta vale 3 y Huber 2.5.]{componente="BiasVarianceViz"}
```yaml
modo: perdidas
familia: regresion
valores:
  punto: 3
  delta: 1
```
:::

## Errores comunes

- **Elegir la cuadrática por costumbre.** Si los datos tienen atípicos o los errores grandes no cuestan proporcionalmente más, conviene una pérdida robusta.
- **Confundir la pérdida de entrenamiento con la métrica final.** Se puede entrenar con pérdida logística y reportar exactitud; son cosas distintas.
- **Minimizar directamente la cero-uno.** Su gradiente es cero casi en todas partes, así que un optimizador no sabe hacia dónde moverse.
- **Olvidar la escala de Huber.** El umbral $\delta$ está en las unidades del residuo; un $\delta = 1$ no significa lo mismo en minutos que en horas.

:::figura[Huber con umbral pequeño: con δ = 0.3 la pérdida es lineal casi desde el origen y se comporta como la absoluta.]{componente="BiasVarianceViz"}
```yaml
modo: perdidas
familia: regresion
valores:
  punto: 2
  delta: 0.3
```
:::

## Conexiones

Cada tarea de [[clasificacion-vs-regresion]] pide su propia pérdida. Promediar la pérdida sobre los datos y buscar la regla que la minimiza es la [[minimizacion-del-riesgo-empirico]], que suele resolverse con [[descenso-de-gradiente]]. Que la media minimice la pérdida cuadrática y la [[mediana]] la absoluta conecta con la [[media-aritmetica]] y la estadística descriptiva. El riesgo es la [[esperanza-matematica]] de la pérdida.

## Formulario

:::formula[Pérdida cuadrática y absoluta]
$$
L_2(r) = r^2, \qquad L_1(r) = |r|, \qquad r = y - \hat y
$$

- $r$: residuo; $y$: valor real; $\hat y$: predicción.
:::

:::formula[Pérdida de Huber]
$$
L_\delta(r) = \begin{cases} \tfrac{1}{2} r^2 & |r| \le \delta \\ \delta\big(|r| - \tfrac{1}{2}\delta\big) & |r| > \delta \end{cases}
$$

- $\delta$: umbral en el que la pérdida pasa de cuadrática a lineal; $r$: residuo.
:::

:::formula[Pérdidas de clasificación]
$$
\mathbf{1}\{m \le 0\}, \qquad \max(0, 1 - m), \qquad \log_2(1 + e^{-m}), \qquad e^{-m}
$$

- $m = y f(\mathbf{x})$: margen, con $y \in \{-1, 1\}$ y $f(\mathbf{x})$ la puntuación del clasificador.
- En orden: cero-uno, bisagra, logística en base 2 y exponencial.
:::

:::formula[Riesgo]
$$
R(f) = \mathbb{E}\big[L(Y, f(\mathbf{X}))\big]
$$

- $R(f)$: pérdida esperada de la regla $f$ sobre casos nuevos; $L$: pérdida; $\mathbf{X}$, $Y$: entrada y salida aleatorias.
:::
