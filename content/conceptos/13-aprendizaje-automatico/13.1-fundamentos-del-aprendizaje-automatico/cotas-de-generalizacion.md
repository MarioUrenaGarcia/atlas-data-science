---
id: cotas-de-generalizacion
titulo: Cotas de generalización
titulo_en: Generalization bounds
alias:
  - cotas de riesgo
  - desigualdades de generalización
  - convergencia uniforme
modulo: 13
submodulo: '13.1'
orden: 21
nivel: avanzado
prerrequisitos:
  - complejidad-de-rademacher
relaciones:
  - tipo: relacionado
    id: aprendizaje-pac
etiquetas:
  - Hoeffding
  - cota de la unión
  - convergencia uniforme
  - cota VC
  - confianza
resumen: >
  Desigualdades que garantizan, con probabilidad alta, que el error en datos nuevos no supera el error
  de entrenamiento más un término que crece con la capacidad de la clase y decrece con el tamaño de la muestra.
formula: 'P\Big(\forall h \in \mathcal{H}:\ R(h) \le \hat R_n(h) + \sqrt{\tfrac{\ln |\mathcal{H}| + \ln(2/\delta)}{2n}}\Big) \ge 1 - \delta'
visualizacion:
  componente: LearningTheoryViz
  parametros:
    modo: cotas
    valores:
      n: 100
      k: 20
      delta: 0.05
      eta: 0.1
    casos:
      - nombre: 'Elegir entre 20 reglas de aprobación'
        descripcion: 'Con 100 solicitudes y 20 umbrales candidatos, la cota garantiza una brecha menor que 0.183 con probabilidad 0.95; la brecha simulada es menor.'
        valores: {n: 100, k: 20, delta: 0.05, eta: 0.1}
      - nombre: 'Cuatro veces más datos'
        descripcion: 'Con 400 solicitudes la cota baja a la mitad, 0.091: el término decrece como 1 entre raíz de n.'
        valores: {n: 400, k: 20, delta: 0.05, eta: 0.1}
      - nombre: 'Clase mucho mayor'
        descripcion: 'Con 200 candidatos en lugar de 20 la cota apenas sube, porque el tamaño de la clase entra en logaritmo.'
        valores: {n: 100, k: 200, delta: 0.05, eta: 0.1}
referencias:
  - clave: murphy
  - clave: hastie-esl
publicado: true
---

## Intuición

Un banco prueba 20 reglas para aprobar créditos, cada una con un umbral de ingreso distinto, y elige la que menos se equivocó con 100 solicitudes históricas. El error de esa regla en las 100 solicitudes es optimista: fue elegida por equivocarse poco ahí. ¿Cuánto peor le irá con solicitudes nuevas? Una cota de generalización responde con una garantía: con probabilidad al menos 95 %, el error nuevo no superará el error histórico en más de cierta cantidad.

La cuenta se arma en dos pasos. Para una sola regla fija, su error en la muestra es un promedio de 100 aciertos y fallos, y la desigualdad de Hoeffding dice que rara vez se aleja mucho de su error real. Pero se eligió entre 20 reglas, y alguna podría haber tenido suerte; la cota de la unión reparte la probabilidad de fallar entre las 20, lo que añade un término $\ln 20$. El resultado vale para todas las reglas a la vez, y por eso también para la elegida.

Las cotas tienen siempre la misma forma: error de entrenamiento más un término de complejidad. Ese término crece con la capacidad de la clase, el número de reglas, su dimensión VC o su complejidad de Rademacher, y decrece como $1/\sqrt{n}$. Suelen ser pesimistas en números absolutos, pero describen bien cómo dependen la confianza, los datos y la capacidad.

## Definición

:::teorema[Cota para una clase finita]
Sea $\mathcal{H}$ una clase finita y $L$ una pérdida con valores en $[0, 1]$. Para cualquier $\delta \in (0, 1)$, con probabilidad al menos $1 - \delta$ sobre la muestra de tamaño $n$, para toda $h \in \mathcal{H}$ a la vez,
$$
|R(h) - \hat R_n(h)| \le \sqrt{\frac{\ln |\mathcal{H}| + \ln(2/\delta)}{2n}}.
$$
:::

:::demostracion
Para cada $h$ fija, la desigualdad de Hoeffding da $P(|R(h) - \hat R_n(h)| > t) \le 2e^{-2nt^2}$. Por la cota de la unión, la probabilidad de que esto ocurra para alguna de las $|\mathcal{H}|$ reglas es a lo más $2|\mathcal{H}|e^{-2nt^2}$. Igualando a $\delta$ y despejando $t$ se obtiene la cota.
:::

:::teorema[Cota VC]
Si $\mathcal{H}$ es una clase de clasificadores con dimensión VC $d$, con probabilidad al menos $1 - \delta$, para toda $h \in \mathcal{H}$,
$$
R(h) \le \hat R_n(h) + \sqrt{\frac{8}{n}\Big(d \ln \frac{2en}{d} + \ln \frac{4}{\delta}\Big)}.
$$
:::

:::nota[Qué representa cada elemento]
- $h$ = una regla de aprobación, definida por un umbral de ingreso.
- $\hat R_n(h)$ = la fracción de solicitudes históricas que la regla clasifica mal.
- $R(h)$ = la fracción que clasificará mal entre las solicitudes futuras.
:::

:::nota[Qué hace cada parámetro]
- **$n$, tamaño de la muestra:** si se multiplica por 4, el término de complejidad se reduce a la mitad.
- **$K = |\mathcal{H}|$, número de reglas:** si aumenta, la cota sube, pero solo como $\sqrt{\ln K}$.
- **$\delta$, probabilidad de fallar:** si se exige más pequeña, la cota sube como $\sqrt{\ln(1/\delta)}$.
- **$\eta$, ruido en las etiquetas:** no cambia la cota, que vale para cualquier distribución, pero sí la brecha simulada.
:::

:::nota[Qué significa cada símbolo]
- $\mathcal{H}$: clase de reglas; $|\mathcal{H}|$: su tamaño; $d$: dimensión VC; $n$: tamaño de la muestra.
- $R(h)$: riesgo; $\hat R_n(h)$: riesgo empírico; $\delta$: probabilidad de que la garantía falle.
- $\ln$: logaritmo natural; $e$: base del logaritmo natural; $t$: tamaño de la desviación.
:::

## Cómo usar la visualización

El eje horizontal es el tamaño de la muestra. La curva azul es la cota de Hoeffding con la unión para $K$ umbrales, la verde punteada es la cota VC de los umbrales y la naranja es la brecha observada: para cada tamaño se repite el experimento 150 veces y se toma el cuantil $1 - \delta$ de la mayor diferencia entre error real y error en la muestra entre todas las reglas. La línea vertical marca el $n$ elegido; la reproducción lo recorre.

Comprueba que la curva naranja queda debajo de la azul en todo $n$. Multiplica $K$ por 10 y observa qué tan poco sube la cota. Compara la cota VC con la de clase finita.

## Ejemplo

El banco elige entre $K = 20$ umbrales con $n = 100$ solicitudes y quiere confianza $1 - \delta = 0.95$.

1. Término de complejidad: $\sqrt{\frac{\ln 20 + \ln 40}{200}} = \sqrt{\frac{2.996 + 3.689}{200}} \approx \sqrt{0.0334} \approx 0.183$.
2. Si la regla elegida se equivocó en 12 de las 100 solicitudes, con probabilidad 0.95 su error futuro es a lo más $0.12 + 0.183 = 0.303$.
3. Con $n = 400$ el término baja a $0.091$, la mitad; con $n = 1000$, a $0.058$.
4. Con $K = 1000$ reglas y $n = 100$, el término sube solo a $0.230$, porque $\ln 1000$ es apenas 2.3 veces $\ln 20$.
5. La cota VC para los umbrales, con $d = 1$ y $n = 100$, da $0.924$, mucho más holgada; con $n = 10{,}000$ baja a $0.111$.

:::figura[Cuatro veces más datos: con n = 400 la cota de clase finita vale 0.091 y la brecha simulada queda por debajo.]{componente="LearningTheoryViz"}
```yaml
modo: cotas
valores:
  n: 400
  k: 20
  delta: 0.05
  eta: 0.1
```
:::

## Propiedades

- **Forma general:** riesgo menor o igual que riesgo empírico más un término de complejidad sobre $\sqrt{n}$.
- **Uniformidad:** la garantía vale para todas las reglas a la vez, por eso aplica a la elegida por minimización del riesgo empírico.
- **Dependencia logarítmica:** el tamaño de la clase y la confianza entran en logaritmo; la muestra, en raíz cuadrada.
- **Holgura:** las cotas VC suelen ser pesimistas por constantes grandes; las de Rademacher, calculadas con los datos, son más ajustadas.
- **Independientes de la distribución:** valen para cualquier distribución de los datos, lo que las hace generales y conservadoras.

:::figura[Clase mucho mayor: con 200 umbrales candidatos la cota de clase finita sube poco, de 0.183 a cerca de 0.21 con n = 100.]{componente="LearningTheoryViz"}
```yaml
modo: cotas
valores:
  n: 100
  k: 200
  delta: 0.05
  eta: 0.1
```
:::

## Errores comunes

- **Tomar la cota como predicción del error.** Es un límite superior con cierta confianza; el error real suele estar bastante por debajo.
- **Aplicar la cota de una regla fija a la regla elegida.** Si se eligió mirando los datos, hace falta la versión uniforme sobre la clase.
- **Olvidar que se eligió entre más reglas de las que se cuentan.** Cada modelo, umbral o hiperparámetro probado forma parte de la clase.
- **Usarla con datos dependientes.** Supone ejemplos independientes; con series de tiempo se necesitan versiones distintas.

:::figura[Confianza más exigente: con δ = 0.01 la cota sube un poco y la curva simulada, ahora el cuantil 0.99, también.]{componente="LearningTheoryViz"}
```yaml
modo: cotas
valores:
  n: 100
  k: 20
  delta: 0.01
  eta: 0.1
```
:::

## Conexiones

Cuantifican la [[generalizacion]] de la [[minimizacion-del-riesgo-empirico]] con medidas de capacidad como la [[dimension-vc]] y la [[complejidad-de-rademacher]]. Son la versión con ruido del [[aprendizaje-pac]]. Su demostración combina una desigualdad de concentración con la [[probabilidad-de-la-union-de-eventos]], y su idea central, que un promedio se acerca a su esperanza, es la de la [[ley-debil-de-los-grandes-numeros]].

## Formulario

:::formula[Cota de clase finita]
$$
|R(h) - \hat R_n(h)| \le \sqrt{\frac{\ln |\mathcal{H}| + \ln(2/\delta)}{2n}}
$$

- $R(h)$: riesgo, error esperado de la regla $h$ en datos nuevos; $\hat R_n(h)$: riesgo empírico, su error promedio en los $n$ ejemplos; $|\mathcal{H}|$: número de reglas de la clase; $n$: número de ejemplos independientes; $\delta$: probabilidad de que la cota falle; $\ln$: logaritmo natural.
- Vale para toda $h \in \mathcal{H}$ con probabilidad al menos $1 - \delta$; pérdida con valores en $[0, 1]$.
:::

:::formula[Desigualdad de Hoeffding para una regla]
$$
P\big(|R(h) - \hat R_n(h)| > t\big) \le 2e^{-2nt^2}
$$

- $R(h)$: riesgo de la regla fija $h$; $\hat R_n(h)$: su riesgo empírico; $t$: desviación; $n$: número de ejemplos independientes; $e$: base del logaritmo natural.
:::

:::formula[Cota VC]
$$
R(h) \le \hat R_n(h) + \sqrt{\frac{8}{n}\Big(d \ln \frac{2en}{d} + \ln \frac{4}{\delta}\Big)}
$$

- $R(h)$, $\hat R_n(h)$: riesgo y riesgo empírico; $n$: número de ejemplos; $d$: dimensión VC de la clase; $e$: base del logaritmo natural; $\ln$: logaritmo natural; $\delta$: probabilidad de que la cota falle; vale para toda $h$ con probabilidad al menos $1 - \delta$.
:::

:::formula[Cota de Rademacher]
$$
R(h) \le \hat R_n(h) + 2\mathfrak{R}_n(\mathcal{H}) + \sqrt{\frac{\ln(1/\delta)}{2n}}
$$

- $R(h)$, $\hat R_n(h)$: riesgo y riesgo empírico; $\mathfrak{R}_n(\mathcal{H})$: complejidad de Rademacher de la clase de pérdidas con $n$ ejemplos; $n$: número de ejemplos; $\delta$: probabilidad de que la cota falle; $\ln$: logaritmo natural.
:::
