---
id: aprendizaje-pac
titulo: Aprendizaje PAC
titulo_en: PAC learning
alias:
  - probablemente aproximadamente correcto
  - aprendizaje probablemente aproximadamente correcto
  - complejidad de muestra
modulo: 13
submodulo: '13.1'
orden: 18
nivel: avanzado
prerrequisitos:
  - teorema-de-no-hay-almuerzo-gratis
relaciones:
  - tipo: relacionado
    id: dimension-vc
etiquetas:
  - complejidad de muestra
  - épsilon y delta
  - umbrales
  - clase finita
  - garantías
resumen: >
  Marco que define cuándo una clase de hipótesis se puede aprender: con suficientes datos, el algoritmo
  produce, con probabilidad al menos 1 - δ, una regla con error a lo más ε.
formula: 'P\big(R(\hat h) \le \varepsilon\big) \ge 1 - \delta \quad \text{si} \quad n \ge \frac{\ln |\mathcal{H}| + \ln(1/\delta)}{\varepsilon}'
visualizacion:
  componente: LearningTheoryViz
  parametros:
    modo: pac
    valores:
      n: 20
      epsilon: 0.1
      delta: 0.05
    casos:
      - nombre: 'Umbral de calidad con 20 piezas'
        descripcion: 'Con 20 piezas la probabilidad de un umbral con error mayor a 0.1 es 0.12, por encima de δ = 0.05: la muestra todavía no basta.'
        valores: {n: 20, epsilon: 0.1, delta: 0.05}
      - nombre: 'Muestra suficiente'
        descripcion: 'Con 30 piezas la probabilidad baja a 0.042, menor que 0.05: se cumple la garantía PAC.'
        valores: {n: 30, epsilon: 0.1, delta: 0.05}
      - nombre: 'Tolerancia más estricta'
        descripcion: 'Exigir ε = 0.02 con δ = 0.05 lleva a que la cota pida 150 piezas; lo exacto basta con 149. La muestra necesaria crece como 1/ε.'
        valores: {n: 50, epsilon: 0.02, delta: 0.05}
referencias:
  - clave: murphy
  - clave: goodfellow
publicado: true
---

## Intuición

Una fábrica clasifica piezas por su dureza: por debajo de cierto valor se rechazan. Nadie conoce el valor exacto del umbral, pero se tiene una muestra de piezas ya revisadas. Una regla razonable es tomar como umbral la pieza aceptada de menor dureza. ¿Cuántas piezas hace falta revisar para confiar en esa regla?

No se puede exigir que la regla sea perfecta: con una muestra finita siempre queda algo de error. Tampoco se puede exigir que funcione con toda muestra: una muestra muy desafortunada siempre es posible. El aprendizaje PAC, de "probablemente aproximadamente correcto", pide algo alcanzable: que con probabilidad alta, $1 - \delta$, la regla tenga error pequeño, a lo más $\varepsilon$.

En el ejemplo del umbral, la regla falla por más de $\varepsilon$ solo si ninguna pieza de la muestra cayó en la franja de ancho $\varepsilon$ justo arriba del umbral verdadero. Eso ocurre con probabilidad $(1 - \varepsilon)^n$, que se vuelve diminuta rápidamente. La teoría PAC generaliza esa cuenta a cualquier clase de hipótesis y dice cuántos datos bastan.

## Definición

:::definicion[Aprendizaje PAC]
Una clase $\mathcal{H}$ es **aprendible PAC** si existe un algoritmo y una función $n_{\mathcal{H}}(\varepsilon, \delta)$ tales que, para toda distribución de las entradas, toda función objetivo en $\mathcal{H}$ y todos $\varepsilon, \delta \in (0, 1)$, con una muestra de $n \ge n_{\mathcal{H}}(\varepsilon, \delta)$ ejemplos independientes el algoritmo devuelve $\hat h$ con
$$
P\big(R(\hat h) \le \varepsilon\big) \ge 1 - \delta.
$$
La función $n_{\mathcal{H}}$ es la **complejidad de muestra**.
:::

:::teorema[Clases finitas]
Si $\mathcal{H}$ es finita y el objetivo está en $\mathcal{H}$, cualquier algoritmo que devuelva una hipótesis sin errores en la muestra cumple la garantía PAC con
$$
n \ge \frac{\ln |\mathcal{H}| + \ln(1/\delta)}{\varepsilon}.
$$
:::

:::demostracion
Una hipótesis con error mayor que $\varepsilon$ acierta un ejemplo al azar con probabilidad menor que $1 - \varepsilon$, y los $n$ con probabilidad menor que $(1 - \varepsilon)^n \le e^{-\varepsilon n}$. Por la cota de la unión, la probabilidad de que alguna de las $|\mathcal{H}|$ hipótesis malas no cometa errores es a lo más $|\mathcal{H}|\,e^{-\varepsilon n}$, que es menor o igual que $\delta$ si $n$ cumple la desigualdad.
:::

:::nota[Qué representa cada elemento]
- El umbral verdadero $\theta$ = la dureza mínima aceptable, desconocida.
- $\hat h$ = el umbral aprendido, la menor dureza aceptada de la muestra.
- $R(\hat h)$ = la fracción de piezas futuras que el umbral aprendido clasificará mal.
:::

:::nota[Qué hace cada parámetro]
- **$n$, tamaño de la muestra:** si aumenta, la probabilidad de fallar por más de $\varepsilon$ baja de forma exponencial.
- **$\varepsilon$, error tolerado:** si se exige más pequeño, hacen falta más datos, en proporción a $1/\varepsilon$.
- **$\delta$, probabilidad de fallar permitida:** si se exige más pequeña, hacen falta más datos, pero solo en proporción a $\ln(1/\delta)$.
:::

:::nota[Qué significa cada símbolo]
- $\mathcal{H}$: clase de hipótesis; $|\mathcal{H}|$: su tamaño; $\hat h$: hipótesis aprendida.
- $R(\hat h)$: error de la hipótesis en datos nuevos; $\varepsilon$: error tolerado; $\delta$: probabilidad de fallar.
- $n$: tamaño de la muestra; $n_{\mathcal{H}}(\varepsilon, \delta)$: complejidad de muestra; $\ln$: logaritmo natural.
:::

## Cómo usar la visualización

La franja de arriba muestra la última muestra: puntos de las dos clases, el umbral verdadero en negro, el aprendido punteado y, sombreada, la zona de ancho $\varepsilon$ cuya falta de puntos causa un fallo. Cada paso de la reproducción repite el experimento con una muestra nueva; el histograma acumula el error de cada repetición, en naranja si supera $\varepsilon$. El panel compara la fracción de fallos con la probabilidad exacta $(1 - \varepsilon)^n$, la cota $e^{-n\varepsilon}$ y $\delta$.

Agrega 200 repeticiones y compara la fracción de fallos con la exacta. Sube $n$ hasta que el veredicto cambie: como usa la probabilidad exacta, cambia en $n = 29$, una pieza antes de las 30 que pide la cota. Reduce $\varepsilon$ y observa cuánto crece el $n$ necesario.

## Ejemplo

Para el umbral de dureza con $\varepsilon = 0.1$ y $\delta = 0.05$:

1. Con $n = 20$ piezas, la probabilidad de fallar por más de $0.1$ es $(0.9)^{20} \approx 0.122$, mayor que $0.05$: no se cumple la garantía.
2. La cota $e^{-n\varepsilon} \le \delta$ pide $n \ge \ln(1/\delta)/\varepsilon = \ln 20 / 0.1 \approx 29.96$, es decir, 30 piezas.
3. Con 30 piezas, $(0.9)^{30} \approx 0.042 \le 0.05$: la garantía se cumple.
4. Si se quiere $\varepsilon = 0.02$ con el mismo $\delta$, la cota pide $\ln 20 / 0.02 \approx 150$ piezas: cinco veces menos error requiere cinco veces más datos.
5. Para una clase finita de $|\mathcal{H}| = 1000$ reglas, con $\varepsilon = 0.05$ y $\delta = 0.01$, bastan $n \ge (\ln 1000 + \ln 100)/0.05 \approx 230.3$, es decir, 231 ejemplos.

:::figura[Muestra suficiente: con 30 piezas casi todas las repeticiones quedan con error menor que 0.1; la probabilidad exacta de fallar es 0.042, así que en las 40 repeticiones iniciales es normal no ver ningún fallo o ver uno o dos.]{componente="LearningTheoryViz"}
```yaml
modo: pac
valores:
  n: 30
  epsilon: 0.1
  delta: 0.05
```
:::

## Propiedades

- **Dependencia en ε y δ:** para clases finitas, $n$ crece como $1/\varepsilon$ y como $\ln(1/\delta)$; la confianza es barata y la precisión, cara.
- **Tamaño de la clase en logaritmo:** duplicar el número de hipótesis solo añade $\ln 2/\varepsilon$ ejemplos.
- **Clases infinitas:** los umbrales son infinitos y aun así son aprendibles; la medida correcta de su tamaño es la dimensión VC.
- **Caso agnóstico:** si el objetivo no está en la clase, se pide error a lo más $\varepsilon$ por encima del mejor de la clase, y $n$ crece como $1/\varepsilon^2$.
- **Para toda distribución:** la garantía no depende de cómo se distribuyen las entradas, lo que la hace pesimista en casos concretos.

:::figura[Tolerancia más estricta: con ε = 0.02 y 50 piezas, más de un tercio de las repeticiones falla, porque 0.98 elevado a 50 es cerca de 0.36; la cota pide 150 piezas.]{componente="LearningTheoryViz"}
```yaml
modo: pac
valores:
  n: 50
  epsilon: 0.02
  delta: 0.05
```
:::

## Errores comunes

- **Leer la garantía como certeza.** Se cumple con probabilidad $1 - \delta$; una muestra desafortunada siempre es posible.
- **Confundir ε con δ.** $\varepsilon$ es cuánto error se tolera en la regla; $\delta$ es la probabilidad de que la muestra engañe.
- **Usar la cota como el número exacto de datos necesarios.** Es suficiente, no necesaria: suele ser holgada.
- **Aplicarla cuando la distribución cambia.** Supone que los datos nuevos vienen de la misma distribución que la muestra.

:::figura[Muy pocos datos: con 5 piezas el error del umbral aprendido varía mucho entre repeticiones y cerca de 59 % de ellas supera ε = 0.1.]{componente="LearningTheoryViz"}
```yaml
modo: pac
valores:
  n: 5
  epsilon: 0.1
  delta: 0.05
```
:::

## Conexiones

Da una respuesta cuantitativa a la pregunta de la [[generalizacion]] y evita el [[teorema-de-no-hay-almuerzo-gratis]] restringiendo la clase de hipótesis. Para clases infinitas, su tamaño se mide con la [[dimension-vc]], y las garantías en el caso con ruido son las [[cotas-de-generalizacion]]. La demostración usa la [[probabilidad-de-la-union-de-eventos]] y la [[independencia-de-eventos]] de los ejemplos.

## Formulario

:::formula[Garantía PAC]
$$
P\big(R(\hat h) \le \varepsilon\big) \ge 1 - \delta
$$

- $R(\hat h)$: error de la hipótesis aprendida; $\varepsilon$: error tolerado; $\delta$: probabilidad de fallar permitida.
:::

:::formula[Complejidad de muestra de una clase finita]
$$
n \ge \frac{\ln |\mathcal{H}| + \ln(1/\delta)}{\varepsilon}
$$

- $|\mathcal{H}|$: número de hipótesis; $n$: tamaño de muestra suficiente; $\ln$: logaritmo natural.
:::

:::formula[Probabilidad de fallo del umbral]
$$
P\big(R(\hat h) > \varepsilon\big) = (1 - \varepsilon)^{n} \le e^{-n\varepsilon}
$$

- La regla falla si ningún punto cae en la franja de probabilidad $\varepsilon$ arriba del umbral; $e$: base del logaritmo natural.
:::

:::formula[Cota de la unión]
$$
P\Big(\bigcup_{h} A_h\Big) \le \sum_{h} P(A_h)
$$

- $A_h$: evento de que la hipótesis mala $h$ no cometa errores en la muestra.
:::
