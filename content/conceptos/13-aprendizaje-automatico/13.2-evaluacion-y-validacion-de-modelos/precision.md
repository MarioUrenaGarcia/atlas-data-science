---
id: precision
titulo: Precisión
titulo_en: Precision
alias:
  - valor predictivo positivo
  - VPP
modulo: 13
submodulo: '13.2'
orden: 3
nivel: basico
prerrequisitos:
  - matriz-de-confusion
relaciones:
  - tipo: contrasta
    id: sensibilidad-o-recall
etiquetas:
  - valor predictivo positivo
  - falsos positivos
  - alertas
  - prevalencia
  - clasificación
resumen: >
  Proporción de casos predichos como positivos que realmente lo son. Mide qué tan confiables son las
  alertas del modelo y baja cuando la clase positiva es rara.
formula: '\text{precisión} = \frac{VP}{VP + FP}'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: umbral
    metrica: precision
    valores:
      umbral: 1.5
      separacion: 2.5
      prevalencia: 0.4
      n: 1000
    casos:
      - nombre: 'Filtro de correo no deseado'
        descripcion: 'Con 40 % de correo no deseado, casi todo lo que el filtro manda a la carpeta de no deseados lo es de verdad.'
        valores: {umbral: 1.5, separacion: 2.5, prevalencia: 0.4, n: 1000}
      - nombre: 'Mismo filtro, correo raro'
        descripcion: 'Con 2 % de correo no deseado y el mismo umbral, la precisión cae mucho: las falsas alarmas sobre correo legítimo ya pesan más que los aciertos.'
        valores: {umbral: 1.5, separacion: 2.5, prevalencia: 0.02, n: 1000}
      - nombre: 'Umbral muy alto'
        descripcion: 'Con umbral 4 casi solo se marcan los casos más claros: la precisión se acerca a 1 pero se marcan muy pocos.'
        valores: {umbral: 4, separacion: 2.5, prevalencia: 0.4, n: 1000}
referencias:
  - clave: james-isl
  - clave: murphy
publicado: true
---

## Intuición

Un filtro manda correos a la carpeta de no deseados. Para el usuario importa una pregunta: de lo que el filtro aparta, ¿cuánto era de verdad basura? Si aparta cien correos y noventa y cinco eran basura, sus alertas son confiables; si solo diez lo eran, el usuario tiene que revisar la carpeta a mano. Esa proporción es la precisión.

La precisión mira solo la columna de casos predichos como positivos de la matriz de confusión. No dice nada de cuántos correos no deseados se escaparon, eso lo mide la sensibilidad. Se puede tener precisión perfecta marcando solo el caso más evidente.

Una propiedad importante es que depende de la proporción de positivos. El mismo filtro, con las mismas tasas de acierto en cada clase, tiene buena precisión en un buzón lleno de basura y mala precisión en uno donde la basura es rara, porque las pocas falsas alarmas sobre los muchísimos correos legítimos superan a los aciertos.

## Definición

:::definicion[Precisión]
Con las casillas de la matriz de confusión,
$$
\text{precisión} = \frac{VP}{VP + FP},
$$
definida cuando el modelo predice al menos un positivo. Estima $P(Y = 1 \mid \hat Y = 1)$, la probabilidad de que un caso marcado sea positivo.
:::

En términos de la sensibilidad $R$, la especificidad $E$ y la proporción de positivos $\pi$,
$$
\text{precisión} = \frac{\pi R}{\pi R + (1 - \pi)(1 - E)}.
$$

:::nota[Qué representa cada elemento]
- $VP$ = correos no deseados que el filtro apartó.
- $FP$ = correos legítimos que el filtro apartó por error.
- $VP + FP$ = todo lo que terminó en la carpeta de no deseados.
:::

:::nota[Qué hace cada parámetro]
- **$t$, umbral:** si aumenta, se marcan menos casos y los marcados son más claros: la precisión suele subir.
- **$\pi$, proporción de positivos:** si disminuye, con las mismas tasas por clase, la precisión baja.
- **$d$, separación:** si aumenta, menos negativos superan el umbral y la precisión sube.
:::

:::nota[Qué significa cada símbolo]
- $VP$: verdaderos positivos; $FP$: falsos positivos; $Y$: clase real; $\hat Y$: predicción.
- $R$: sensibilidad; $E$: especificidad; $\pi$: proporción de positivos.
:::

## Cómo usar la visualización

Los histogramas muestran las puntuaciones de correos legítimos, en azul, y no deseados, en naranja; lo que está a la derecha del umbral se marca como no deseado. La fórmula calcula la precisión con las cuentas actuales, que la tabla de abajo muestra completas. En la pestaña de la curva precisión-recall se ve cómo cambia la precisión al recorrer los umbrales.

Sube el umbral y observa que la precisión aumenta mientras la sensibilidad baja. Carga el caso del correo raro y observa la caída de precisión con el mismo umbral. Abre la curva precisión-recall y localiza el punto actual.

## Ejemplo

Un filtro detecta el 90 % del correo no deseado (sensibilidad $0.9$) y marca por error el 5 % del correo legítimo (especificidad $0.95$).

1. En un buzón con 40 % de correo no deseado y 1000 mensajes: $VP = 0.9 \cdot 400 = 360$ y $FP = 0.05 \cdot 600 = 30$.
2. Precisión: $360/(360 + 30) \approx 0.923$.
3. En un buzón con 1 % de correo no deseado: $VP = 0.9 \cdot 10 = 9$ y $FP = 0.05 \cdot 990 = 49.5$.
4. Precisión: $9/(9 + 49.5) \approx 0.154$. Cinco de cada seis correos apartados son legítimos.
5. Con la fórmula: $\frac{0.01 \cdot 0.9}{0.01 \cdot 0.9 + 0.99 \cdot 0.05} = \frac{0.009}{0.0585} \approx 0.154$. El filtro es el mismo; cambió la población.

:::figura[Mismo filtro, correo raro: con 2 % de positivos y el mismo umbral, la columna de positivos predichos se llena de falsos positivos y la precisión cae.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: precision
valores:
  umbral: 1.5
  separacion: 2.5
  prevalencia: 0.02
  n: 2000
```
:::

## Propiedades

- **Depende de la prevalencia:** a igual sensibilidad y especificidad, la precisión crece con $\pi$.
- **Compromiso con la sensibilidad:** subir el umbral suele aumentar la precisión y reducir la sensibilidad.
- **No monótona en el umbral:** en muestras finitas, la precisión puede subir y bajar al mover el umbral, porque numerador y denominador cambian a la vez.
- **Igual al valor predictivo positivo:** en medicina se llama así y se calcula con el teorema de Bayes.
- **Indefinida sin positivos predichos:** si el modelo no marca nada, el cociente es $0/0$; la visualización muestra 0 en ese caso.

:::figura[Curva precisión-recall del filtro: al bajar el umbral la sensibilidad crece y la precisión baja; la línea punteada es la proporción de positivos, la precisión de marcar todo.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: precision
vista: pr
valores:
  umbral: 1.5
  separacion: 2.5
  prevalencia: 0.4
  n: 1000
```
:::

## Errores comunes

- **Confundir precisión con exactitud.** La precisión solo mira los casos marcados; la exactitud mira todos.
- **Reportarla sin la sensibilidad.** Una precisión de 1 puede lograrse marcando un solo caso.
- **Trasladarla a otra población.** La precisión medida en un estudio con 40 % de positivos no vale para una población con 1 %.
- **Confundirla con la precisión de una medición.** En estadística descriptiva, "precisión" se refiere a la variabilidad; aquí es una proporción de aciertos entre los positivos predichos.

:::figura[Umbral muy alto: con umbral 4 casi solo se marcan los casos más claros; la precisión se acerca a 1 y la sensibilidad es baja.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: precision
valores:
  umbral: 4
  separacion: 2.5
  prevalencia: 0.4
  n: 1000
```
:::

## Conexiones

Se lee en la columna de positivos predichos de la [[matriz-de-confusion]] y se contrasta con la [[sensibilidad-o-recall|sensibilidad]], que mira la fila de positivos reales. Ambas se combinan en [[f1-y-f-beta|F1]] y se grafican juntas en la [[curva-precision-recall]]. Su dependencia de la prevalencia es el [[teorema-de-bayes]] aplicado a una prueba, como en la [[probabilidad-condicional]].

## Formulario

:::formula[Precisión]
$$
\text{precisión} = \frac{VP}{VP + FP}
$$

- $VP$: verdaderos positivos; $FP$: falsos positivos; el denominador son todos los casos predichos positivos.
:::

:::formula[Precisión con prevalencia]
$$
\text{precisión} = \frac{\pi R}{\pi R + (1 - \pi)(1 - E)}
$$

- $\pi$: proporción de positivos; $R$: sensibilidad; $E$: especificidad; $1 - E$: tasa de falsos positivos.
:::

:::formula[Interpretación probabilística]
$$
\text{precisión} \approx P(Y = 1 \mid \hat Y = 1)
$$

- $Y$: clase real; $\hat Y$: clase predicha.
:::
